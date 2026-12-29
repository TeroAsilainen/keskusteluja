export function text(value, { min = 1, max, field }) {
  if (typeof value !== 'string') {
    return `${field} on pakollinen tekstikenttä.`;
  }
  const normalized = value.trim();
  if (normalized.length < min || normalized.length > max) {
    return `${field} pituuden tulee olla ${min}–${max} merkkiä.`;
  }
  return null;
}

export function validId(value) {
  return typeof value === 'string' && /^[1-9]\d*$/.test(value);
}

export function sendValidationError(res, error) {
  if (error) {
    res.status(400).json({ error });
    return true;
  }
  return false;
}
