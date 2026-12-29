export function notFound(req, res) {
  res.status(404).json({ error: 'Rajapintaa ei löytynyt.' });
}

export function handleError(error, req, res, next) {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Pyyntö ei sisältänyt kelvollista JSON-dataa.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Pyyntö on liian suuri.' });
  }
  if (error.code === 'DB_CONFIG_MISSING') {
    console.error(error);
    return res.status(503).json({
      error: 'Tietokannan salasana puuttuu. Tarkista backendin .env-tiedoston POSTGRES_PASSWORD tai PGPASSWORD.'
    });
  }
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: 'Palvelimella tapahtui virhe.' });
}
