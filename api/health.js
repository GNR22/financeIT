const { getPool } = require('../lib/db');
const { sendJson } = require('../lib/http');

/**
 * Health check endpoint verifying PostgreSQL connectivity and required public tables.
 */
module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  }

  try {
    const pool = getPool();
    const dbResult = await pool.query('SELECT current_database() AS database');
    const tablesResult = await pool.query(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('budget', 'expenses') ORDER BY tablename"
    );

    return sendJson(res, 200, {
      ok: true,
      database: dbResult.rows[0].database,
      tables: tablesResult.rows.map(r => r.tablename),
    });
  } catch (err) {
    console.error('health check error:', err);
    return sendJson(res, 500, { ok: false, error: 'Database connection failed.' });
  }
};
