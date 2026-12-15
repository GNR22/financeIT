const { getPool } = require('../lib/db');
const { parseBody, sendText } = require('../lib/http');

function isValidIsoDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Validates and saves a new expense item into public.expenses.
 */
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendText(res, 405, 'Method Not Allowed');
  }

  try {
    const body = await parseBody(req);
    const expense = typeof body.item === 'string' ? body.item.trim() : '';
    const price = Number(body.amount);
    const date = typeof body.date === 'string' ? body.date.trim() : '';

    if (!expense || body.amount === undefined || !date) {
      return sendText(res, 400, 'Error: All fields are required.');
    }

    if (expense.length > 255) {
      return sendText(res, 400, 'Error: Expense description must be 255 characters or fewer.');
    }

    if (!Number.isFinite(price) || price <= 0) {
      return sendText(res, 400, 'Error: Price must be a positive number.');
    }

    if (!isValidIsoDate(date)) {
      return sendText(res, 400, 'Error: Invalid date format. Use YYYY-MM-DD.');
    }

    const pool = getPool();
    await pool.query(
      'INSERT INTO public.expenses ("Expenses", "Price", "Date") VALUES ($1, $2, $3)',
      [expense, price.toFixed(2), date]
    );

    return sendText(res, 200, 'Expense added successfully.');
  } catch (err) {
    console.error('saveexpenses error:', err);
    return sendText(res, 500, 'An error occurred. Please try again later.');
  }
};
