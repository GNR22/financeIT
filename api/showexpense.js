const { getPool } = require('../lib/db');
const { sendJson } = require('../lib/http');

/**
 * Returns all expense records as JSON ordered by Date ascending.
 */
module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  try {
    const pool = getPool();
    const { rows } = await pool.query(
      'SELECT id, "Expenses", "Price", TO_CHAR("Date", \'YYYY-MM-DD\') AS "Date" FROM public.expenses ORDER BY "Date" ASC, id ASC'
    );

    return sendJson(res, 200, rows);
  } catch (err) {
    console.error('showexpense error:', err);
    return sendJson(res, 500, { error: 'Failed to load expenses.' });
  }
};
