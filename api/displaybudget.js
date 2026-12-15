const { getPool } = require('../lib/db');
const { sendText, escapeHtml } = require('../lib/http');

function formatCurrency(value) {
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Returns HTML table rows for all budget entries ordered by id ascending.
 */
module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendText(res, 405, 'Method Not Allowed');
  }

  try {
    const pool = getPool();
    const { rows } = await pool.query(
      'SELECT id, perday, perweek, permonth FROM public.budget ORDER BY id ASC'
    );

    if (rows.length === 0) {
      return sendText(
        res,
        200,
        "<tr><td colspan='4'>No records found</td></tr>",
        'text/html; charset=utf-8'
      );
    }

    const htmlRows = rows
      .map(
        row => `<tr>
  <td>${escapeHtml(row.id)}</td>
  <td>₱${escapeHtml(formatCurrency(row.perday))}</td>
  <td>₱${escapeHtml(formatCurrency(row.perweek))}</td>
  <td>₱${escapeHtml(formatCurrency(row.permonth))}</td>
</tr>`
      )
      .join('\n');

    return sendText(res, 200, htmlRows, 'text/html; charset=utf-8');
  } catch (err) {
    console.error('displaybudget error:', err);
    return sendText(
      res,
      500,
      "<tr><td colspan='4'>Failed to load budget history</td></tr>",
      'text/html; charset=utf-8'
    );
  }
};
