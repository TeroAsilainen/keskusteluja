import { query } from '../config/db.js';

export async function createUser(username, passwordHash) {
  const result = await query(
    'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username',
    [username, passwordHash]
  );
  return result.rows[0];
}

export async function findUserByUsername(username) {
  const result = await query(
    'SELECT id, username, password_hash FROM users WHERE username = $1',
    [username]
  );
  return result.rows[0] || null;
}

export async function findUserById(userId) {
  const result = await query('SELECT id, username FROM users WHERE id = $1', [userId]);
  return result.rows[0] || null;
}
