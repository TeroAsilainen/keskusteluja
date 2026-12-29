import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { pool, query } from '../src/config/db.js';
import app from '../src/app.js';

const integration = Boolean(process.env.DATABASE_URL || process.env.PGHOST);
const suite = integration ? test : (name, fn) => test(name, { skip: true }, fn);
const prefix = `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
let founderId;
let outsiderId;
let groupId;
let discussionId;
let requestId;
let founderToken;
let outsiderToken;

before(async () => {
  if (!integration) return;
  const founder = await query(
    'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id',
    [`${prefix}_founder`, 'test-hash']
  );
  const outsider = await query(
    'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id',
    [`${prefix}_outsider`, 'test-hash']
  );
  founderId = founder.rows[0].id;
  outsiderId = outsider.rows[0].id;
  const group = await query(
    'INSERT INTO groups (name, founder_id) VALUES ($1, $2) RETURNING id',
    [`${prefix} group`, founderId]
  );
  groupId = group.rows[0].id;
  await query('INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3)', [groupId, founderId, 'founder']);
  const discussion = await query(
    'INSERT INTO discussions (group_id, title, body, author_id) VALUES ($1, $2, $3, $4) RETURNING id',
    [groupId, 'Test discussion', 'Test body', founderId]
  );
  discussionId = discussion.rows[0].id;
  const joinRequest = await query(
    'INSERT INTO join_requests (group_id, user_id) VALUES ($1, $2) RETURNING id',
    [groupId, outsiderId]
  );
  requestId = joinRequest.rows[0].id;
  founderToken = jwt.sign({ username: `${prefix}_founder` }, process.env.JWT_SECRET, { subject: String(founderId) });
  outsiderToken = jwt.sign({ username: `${prefix}_outsider` }, process.env.JWT_SECRET, { subject: String(outsiderId) });
});

after(async () => {
  if (integration) {
    if (groupId) await query('DELETE FROM groups WHERE id = $1', [groupId]);
    const userIds = [founderId, outsiderId].filter(Boolean);
    if (userIds.length) await query('DELETE FROM users WHERE id = ANY($1::bigint[])', [userIds]);
  }
  await pool.end();
});

test('terveystarkistus on avoin ilman kirjautumista', async () => {
  const response = await request(app).get('/api/health');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok' });
});

test('keskustelurajapinta vaatii kirjautumisen', async () => {
  const response = await request(app).get('/api/groups/1/discussions');
  assert.equal(response.status, 401);
});

test('rekisteröinnin virheelliset syötteet hylätään ennen tietokantakutsua', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ username: 'ab', password: 'short' });
  assert.equal(response.status, 400);
});

test('virheellinen JSON palauttaa selkeän 400-virheen', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .set('Content-Type', 'application/json')
    .send('{"username":');
  assert.equal(response.status, 400);
  assert.match(response.body.error, /JSON/);
});

test('vieraan originin pyynnöt hylätään', async () => {
  const response = await request(app).post('/api/auth/logout').set('Origin', 'https://example.invalid');
  assert.equal(response.status, 403);
});

suite('ryhmän jäsenyyden käyttöoikeudet', async (t) => {
  await t.test('ulkopuolinen ei näe keskusteluja eikä kommentteja', async () => {
    const discussions = await request(app).get(`/api/groups/${groupId}/discussions`).set('Cookie', `session=${outsiderToken}`);
    const comments = await request(app).get(`/api/discussions/${discussionId}/comments`).set('Cookie', `session=${outsiderToken}`);
    assert.equal(discussions.status, 403);
    assert.equal(comments.status, 403);
  });

  await t.test('vain perustaja voi nähdä liittymispyynnöt', async () => {
    const outsider = await request(app).get(`/api/groups/${groupId}/requests`).set('Cookie', `session=${outsiderToken}`);
    const founder = await request(app).get(`/api/groups/${groupId}/requests`).set('Cookie', `session=${founderToken}`);
    assert.equal(outsider.status, 403);
    assert.equal(founder.status, 200);
    assert.equal(founder.body.requests.length, 1);
  });

  await t.test('hyväksyntä lisää jäsenen ja päivittää pyynnön atomisesti', async () => {
    const approval = await request(app)
      .patch(`/api/groups/${groupId}/requests/${requestId}`)
      .set('Cookie', `session=${founderToken}`)
      .send({ decision: 'approved' });
    assert.equal(approval.status, 200);
    assert.equal(approval.body.request.status, 'approved');

    const discussions = await request(app).get(`/api/groups/${groupId}/discussions`).set('Cookie', `session=${outsiderToken}`);
    assert.equal(discussions.status, 200);
  });

  await t.test('vain perustaja voi poistaa keskustelun, jonka kommentit poistuvat mukana', async () => {
    const comment = await request(app)
      .post(`/api/discussions/${discussionId}/comments`)
      .set('Cookie', `session=${outsiderToken}`)
      .send({ body: 'Member comment' });
    assert.equal(comment.status, 201);

    const ownComment = await request(app)
      .delete(`/api/discussions/comments/${comment.body.comment.id}`)
      .set('Cookie', `session=${outsiderToken}`);
    assert.equal(ownComment.status, 204);

    const moderatedComment = await request(app)
      .post(`/api/discussions/${discussionId}/comments`)
      .set('Cookie', `session=${outsiderToken}`)
      .send({ body: 'Comment for founder moderation' });
    assert.equal(moderatedComment.status, 201);

    const denied = await request(app)
      .delete(`/api/discussions/${discussionId}`)
      .set('Cookie', `session=${outsiderToken}`);
    assert.equal(denied.status, 404);

    const moderation = await request(app)
      .delete(`/api/discussions/comments/${moderatedComment.body.comment.id}`)
      .set('Cookie', `session=${founderToken}`);
    assert.equal(moderation.status, 204);

    await request(app)
      .post(`/api/discussions/${discussionId}/comments`)
      .set('Cookie', `session=${outsiderToken}`)
      .send({ body: 'Comment removed through cascade' });

    const removed = await request(app)
      .delete(`/api/discussions/${discussionId}`)
      .set('Cookie', `session=${founderToken}`);
    assert.equal(removed.status, 204);

    const gone = await request(app)
      .get(`/api/discussions/${discussionId}/comments`)
      .set('Cookie', `session=${outsiderToken}`);
    assert.equal(gone.status, 404);
  });
});
