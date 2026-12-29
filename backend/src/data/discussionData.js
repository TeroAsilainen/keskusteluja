import { query } from '../config/db.js';

export async function listGroupDiscussions(groupId) {
  const result = await query(
    `SELECT d.id, d.group_id, d.title, d.body, d.author_id, u.username, d.created_at,
            (SELECT COUNT(*)::int FROM comments c WHERE c.discussion_id = d.id) AS comment_count
     FROM discussions d JOIN users u ON u.id = d.author_id
     WHERE d.group_id = $1 ORDER BY d.created_at DESC, d.id DESC`,
    [groupId]
  );
  return result.rows;
}

export async function createDiscussion(groupId, title, body, authorId) {
  const result = await query(
    `INSERT INTO discussions (group_id, title, body, author_id)
     VALUES ($1, $2, $3, $4) RETURNING id, group_id, title, body, author_id, created_at`,
    [groupId, title, body, authorId]
  );
  return result.rows[0];
}

export async function removeDiscussion(discussionId, userId) {
  const result = await query(
    `DELETE FROM discussions d USING groups g
     WHERE d.id = $1 AND g.id = d.group_id AND g.founder_id = $2 RETURNING d.id`,
    [discussionId, userId]
  );
  return result.rowCount > 0;
}

export async function findDiscussion(discussionId) {
  const result = await query(
    `SELECT d.id, d.group_id, d.title, d.body, d.author_id, u.username, d.created_at,
            g.founder_id
     FROM discussions d JOIN users u ON u.id = d.author_id
     JOIN groups g ON g.id = d.group_id WHERE d.id = $1`,
    [discussionId]
  );
  return result.rows[0] || null;
}

export async function listDiscussionComments(discussionId) {
  const result = await query(
    `SELECT c.id, c.discussion_id, c.body, c.author_id, u.username, c.created_at
     FROM comments c JOIN users u ON u.id = c.author_id
     WHERE c.discussion_id = $1 ORDER BY c.created_at ASC, c.id ASC`,
    [discussionId]
  );
  return result.rows;
}

export async function createComment(discussionId, authorId, body) {
  const result = await query(
    `INSERT INTO comments (discussion_id, author_id, body)
     VALUES ($1, $2, $3) RETURNING id, discussion_id, author_id, body, created_at`,
    [discussionId, authorId, body]
  );
  return result.rows[0];
}

export async function removeComment(commentId, userId) {
  const result = await query(
    `DELETE FROM comments c USING discussions d, groups g
     WHERE c.id = $1 AND d.id = c.discussion_id AND g.id = d.group_id
       AND (c.author_id = $2 OR g.founder_id = $2) RETURNING c.id`,
    [commentId, userId]
  );
  return result.rowCount > 0;
}
