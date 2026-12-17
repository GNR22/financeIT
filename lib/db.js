const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

/**
 * Loads key=value pairs from the root .env file into process.env when not already
 * injected by Docker, Docker Compose, or Vercel runtime environments.
 */
function loadLocalEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) {
    return;
  }

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith("'") && value.endsWith("'")) ||
      (value.startsWith('"') && value.endsWith('"'))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

/**
 * Returns the PostgreSQL connection pool configured from environment variables.
 */
function getPool() {
  if (globalThis.__financeitPool) {
    return globalThis.__financeitPool;
  }

  loadLocalEnv();

  if (!process.env.DB_HOST && !process.env.DATABASE_URL) {
    throw new Error(
      'Missing database configuration: set DB_HOST/DB_USERNAME/DB_PASSWORD or DATABASE_URL.'
    );
  }

  const sslMode = (process.env.DB_SSLMODE || 'require').toLowerCase();
  const ssl = sslMode === 'disable' ? false : { rejectUnauthorized: false };

  const poolConfig = process.env.DB_HOST
    ? {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 5432),
        database: process.env.DB_DATABASE || 'postgres',
        user: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        ssl,
        max: 5,
      }
    : {
        connectionString: process.env.DATABASE_URL,
        ssl,
        max: 5,
      };

  globalThis.__financeitPool = new Pool(poolConfig);
  return globalThis.__financeitPool;
}

async function query(text, params = []) {
  return getPool().query(text, params);
}

async function closePool() {
  if (globalThis.__financeitPool) {
    await globalThis.__financeitPool.end();
    globalThis.__financeitPool = null;
  }
}

module.exports = { getPool, query, closePool, loadLocalEnv };
