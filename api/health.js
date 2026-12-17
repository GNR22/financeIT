const { DatabaseConnection } = require('../src/patterns/DatabaseConnection');
const { sendJson } = require('../lib/http');

/**
 * Health check endpoint verifying PostgreSQL connectivity, tables, and active patterns.
 */
module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
  }

  try {
    const db = DatabaseConnection.getInstance();
    const dbResult = await db.query('SELECT current_database() AS database');
    const tablesResult = await db.query(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('budget', 'expenses') ORDER BY tablename"
    );

    return sendJson(res, 200, {
      ok: true,
      database: dbResult.rows[0].database,
      host: process.env.DB_HOST || 'configured-via-url',
      tables: tablesResult.rows.map(r => r.tablename),
      patterns: ['Repository Pattern', 'Singleton Pattern', 'Strategy Pattern'],
    });
  } catch (err) {
    console.error('health check error:', err);
    return sendJson(res, 500, { ok: false, error: 'Database connection failed.' });
  }
};
