import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createUser, findUserById, findUserByUsername } from '../data/authData.js';
import { sendValidationError, text } from '../middleware/validation.js';

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000
});

function setSession(res, user) {
  const token = jwt.sign(
    { username: user.username },
    process.env.JWT_SECRET,
    { subject: String(user.id), expiresIn: '7d' }
  );
  res.cookie('session', token, cookieOptions());
}

export async function register(req, res, next) {
  const { username, password } = req.body ?? {};
  const validationError = text(username, { min: 3, max: 30, field: 'Käyttäjätunnus' })
    || text(password, { min: 10, max: 128, field: 'Salasana' })
    || (typeof username === 'string' && !/^[a-zA-Z0-9_.-]+$/.test(username.trim())
      ? 'Käyttäjätunnuksessa voi olla vain kirjaimia, numeroita, pisteitä, yhdysmerkkejä ja alaviivoja.'
      : null);
  if (sendValidationError(res, validationError)) return;

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await createUser(username.trim(), passwordHash);
    setSession(res, user);
    res.status(201).json({ user });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Käyttäjätunnus on jo käytössä.' });
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  const { username, password } = req.body ?? {};
  const validationError = text(username, { min: 1, max: 30, field: 'Käyttäjätunnus' })
    || text(password, { min: 1, max: 128, field: 'Salasana' });
  if (sendValidationError(res, validationError)) return;

  try {
    const user = await findUserByUsername(username.trim());
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Virheellinen käyttäjätunnus tai salasana.' });
    }
    setSession(res, user);
    return res.json({ user: { id: user.id, username: user.username } });
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res) {
  res.clearCookie('session', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/'
  });
  res.status(204).end();
}

export async function me(req, res, next) {
  try {
    const user = await findUserById(req.user.id);
    if (!user) return res.status(401).json({ error: 'Käyttäjää ei löytynyt.' });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
}
