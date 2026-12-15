const { getPool } = require('../lib/db');
const { parseBody, sendText } = require('../lib/http');

/**
 * Saves daily, weekly, and monthly budget allowance values into public.budget.
 */
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendText(res, 405, 'Method Not Allowed');
  }

  try {
    const body = await parseBody(req);
    const perday = Number(body.perday ?? 0);
    const perweek = Number(body.perweek ?? 0);
    const permonth = Number(body.permonth ?? 0);

    const validNumbers =
      Number.isFinite(perday) &&
      Number.isFinite(perweek) &&
      Number.isFinite(permonth) &&
      perday >= 0 &&
      perweek >= 0 &&
      permonth >= 0 &&
      (perday > 0 || perweek > 0 || permonth > 0);

    if (!validNumbers) {
      return sendText(res, 400, 'Error: Invalid budget amounts.');
    }

    const pool = getPool();
    await pool.query(
      'INSERT INTO public.budget (perday, perweek, permonth) VALUES ($1, $2, $3)',
      [perday.toFixed(2), perweek.toFixed(2), permonth.toFixed(2)]
    );

    return sendText(res, 200, 'Transaction saved!');
  } catch (err) {
    console.error('saveallowance error:', err);
    return sendText(res, 500, 'Error saving transaction.');
  }
};
