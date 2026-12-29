import './env.js';
import pg from 'pg';

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;
const databasePassword = process.env.PGPASSWORD ?? process.env.DB_PASSWORD ?? process.env.POSTGRES_PASSWORD;

export const pool = new Pool({
  ...(databaseUrl
    ? {
        connectionString: databaseUrl,
        ...(databasePassword !== undefined ? { password: databasePassword } : {})
      }
    : {
        host: process.env.PGHOST || process.env.DB_HOST || 'localhost',
        port: Number(process.env.PGPORT || process.env.DB_PORT || 5432),
        user: process.env.PGUSER || process.env.DB_USER || process.env.POSTGRES_USER,
        password: databasePassword,
        database: process.env.PGDATABASE || process.env.DB_NAME || process.env.POSTGRES_DB
      }),
  max: 10,
  idleTimeoutMillis: 30000
});

pool.on('error', (error) => {
  console.error('Odottamaton tietokantayhteyden virhe:', error);
});

export function query(text, params) {
  ensureDatabasePassword();
  return pool.query(text, params);
}

export function connect() {
  ensureDatabasePassword();
  return pool.connect();
}

function ensureDatabasePassword() {
  const configuredPassword = [databasePassword].some((value) => typeof value === 'string' && value.length > 0);
  if (configuredPassword) return;

  if (databaseUrl) {
    try {
      const url = new URL(databaseUrl);
      if (url.password || url.searchParams.get('password')) return;
    } catch {
      throw new Error('DATABASE_URL ei ole kelvollinen PostgreSQL-yhteysosoite.');
    }
  }

  const error = new Error('PostgreSQL-salasana puuttuu.');
  error.code = 'DB_CONFIG_MISSING';
  throw error;
}
