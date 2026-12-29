import { connect, query } from '../config/db.js';

export async function listGroups(userId) {
  const result = await query(
    `SELECT g.id, g.name, g.description, g.founder_id,
            (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count,
            EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = g.id AND gm.user_id = $1) AS is_member
     FROM groups g ORDER BY g.created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function createGroup(name, description, founderId) {
  const client = await connect();
  let transactionOpen = false;
  try {
    await client.query('BEGIN');
    transactionOpen = true;
    const inserted = await client.query(
      'INSERT INTO groups (name, description, founder_id) VALUES ($1, $2, $3) RETURNING *',
      [name, description, founderId]
    );
    await client.query(
      'INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3)',
      [inserted.rows[0].id, founderId, 'founder']
    );
    await client.query('COMMIT');
    transactionOpen = false;
    return inserted.rows[0];
  } catch (error) {
    if (transactionOpen) await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function findGroup(groupId, userId) {
  const result = await query(
    `SELECT g.id, g.name, g.description, g.founder_id, g.created_at,
            EXISTS (SELECT 1 FROM group_members gm WHERE gm.group_id = g.id AND gm.user_id = $2) AS is_member,
            (SELECT jr.status FROM join_requests jr
             WHERE jr.group_id = g.id AND jr.user_id = $2
             ORDER BY jr.created_at DESC, jr.id DESC LIMIT 1) AS request_status
     FROM groups g WHERE g.id = $1`,
    [groupId, userId]
  );
  return result.rows[0] || null;
}

export async function listMyGroups(userId) {
  const result = await query(
    `SELECT g.id, g.name, g.description, g.founder_id, gm.role
     FROM groups g JOIN group_members gm ON gm.group_id = g.id
     WHERE gm.user_id = $1 ORDER BY g.created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function isGroupMember(groupId, userId) {
  const result = await query(
    'SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, userId]
  );
  return result.rowCount > 0;
}

export async function createJoinRequest(groupId, userId) {
  const result = await query(
    `INSERT INTO join_requests (group_id, user_id) VALUES ($1, $2)
     ON CONFLICT (group_id, user_id) WHERE status = 'pending' DO NOTHING
     RETURNING id, status, created_at`,
    [groupId, userId]
  );
  return result.rows[0] || null;
}

export async function findGroupFounder(groupId) {
  const result = await query('SELECT founder_id FROM groups WHERE id = $1', [groupId]);
  return result.rows[0] || null;
}

export async function listGroupJoinRequests(groupId) {
  const result = await query(
    `SELECT jr.id, jr.user_id, u.username, jr.status, jr.created_at
     FROM join_requests jr JOIN users u ON u.id = jr.user_id
     WHERE jr.group_id = $1 AND jr.status = 'pending' ORDER BY jr.created_at`,
    [groupId]
  );
  return result.rows;
}

export async function decideJoinRequest(groupId, requestId, decision, userId) {
  const client = await connect();
  let transactionOpen = false;
  try {
    await client.query('BEGIN');
    transactionOpen = true;
    const group = await client.query('SELECT founder_id FROM groups WHERE id = $1 FOR UPDATE', [groupId]);
    if (!group.rowCount) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return { status: 'group-not-found' };
    }
    if (String(group.rows[0].founder_id) !== String(userId)) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return { status: 'forbidden' };
    }
    const joinRequest = await client.query(
      `SELECT id, user_id FROM join_requests
       WHERE id = $1 AND group_id = $2 AND status = 'pending' FOR UPDATE`,
      [requestId, groupId]
    );
    if (!joinRequest.rowCount) {
      await client.query('ROLLBACK');
      transactionOpen = false;
      return { status: 'request-not-found' };
    }
    if (decision === 'approved') {
      await client.query(
        'INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [groupId, joinRequest.rows[0].user_id, 'member']
      );
    }
    await client.query(
      'UPDATE join_requests SET status = $1, decided_at = NOW() WHERE id = $2',
      [decision, requestId]
    );
    await client.query('COMMIT');
    transactionOpen = false;
    return { status: 'updated', id: joinRequest.rows[0].id };
  } catch (error) {
    if (transactionOpen) await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
