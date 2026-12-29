import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const token = req.cookies?.session;
  if (!token) {
    return res.status(401).json({ error: 'Kirjaudu sisään jatkaaksesi.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, username: payload.username };
    return next();
  } catch {
    return res.status(401).json({ error: 'Istunto ei ole voimassa. Kirjaudu uudelleen.' });
  }
}

export function protectOrigin(req, res, next) {
  const origin = req.get('origin');
  const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
  if (origin && origin !== allowedOrigin) {
    return res.status(403).json({ error: 'Pyyntöä ei hyväksytty.' });
  }
  return next();
}
