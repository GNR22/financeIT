const { ExpenseRepository } = require('../repositories/ExpenseRepository');
const { parseBody, parseRecordId, sendText, sendJson } = require('../../lib/http');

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

function validateExpensePayload(body) {
  const item = typeof body.item === 'string' ? body.item.trim() : '';
  const amount = Number(body.amount);
  const date = typeof body.date === 'string' ? body.date.trim() : '';

  if (!item || body.amount === undefined || !date) {
    throw new Error('All fields are required.');
  }
  if (item.length > 255) {
    throw new Error('Expense description must be 255 characters or fewer.');
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Price must be a positive number.');
  }
  if (!isValidIsoDate(date)) {
    throw new Error('Invalid date format. Use YYYY-MM-DD.');
  }

  return { item, amount: Number(amount.toFixed(2)), date };
}

class ExpenseController {
  constructor(repository = new ExpenseRepository()) {
    this.repository = repository;
  }

  async list(_req, res) {
    try {
      const rows = await this.repository.findAll();
      return sendJson(res, 200, rows);
    } catch (err) {
      console.error('ExpenseController.list error:', err);
      return sendJson(res, 500, { error: 'Failed to load expenses.' });
    }
  }

  async create(req, res, { json = false } = {}) {
    try {
      const body = await parseBody(req);
      let validated;
      try {
        validated = validateExpensePayload(body);
      } catch (validationErr) {
        return json
          ? sendJson(res, 400, { error: validationErr.message })
          : sendText(res, 400, `Error: ${validationErr.message}`);
      }

      const created = await this.repository.create(validated);
      return json
        ? sendJson(res, 201, { message: 'Expense added successfully.', data: created })
        : sendText(res, 200, 'Expense added successfully.');
    } catch (err) {
      console.error('ExpenseController.create error:', err);
      return json
        ? sendJson(res, 500, { error: 'An error occurred. Please try again later.' })
        : sendText(res, 500, 'An error occurred. Please try again later.');
    }
  }

  async update(req, res) {
    try {
      const body = await parseBody(req);
      const id = parseRecordId(req, body);
      if (!id) {
        return sendJson(res, 400, { error: 'Valid expense ID is required.' });
      }

      let validated;
      try {
        validated = validateExpensePayload(body);
      } catch (validationErr) {
        return sendJson(res, 400, { error: validationErr.message });
      }

      const updated = await this.repository.update(id, validated);
      if (!updated) {
        return sendJson(res, 404, { error: 'Expense record not found.' });
      }

      return sendJson(res, 200, { message: 'Expense updated successfully.', data: updated });
    } catch (err) {
      console.error('ExpenseController.update error:', err);
      return sendJson(res, 500, { error: 'Failed to update expense record.' });
    }
  }

  async remove(req, res) {
    try {
      const id = parseRecordId(req);
      if (!id) {
        return sendJson(res, 400, { error: 'Valid expense ID is required.' });
      }

      const deleted = await this.repository.delete(id);
      if (!deleted) {
        return sendJson(res, 404, { error: 'Expense record not found.' });
      }

      return sendJson(res, 200, { message: 'Expense deleted successfully.', id });
    } catch (err) {
      console.error('ExpenseController.remove error:', err);
      return sendJson(res, 500, { error: 'Failed to delete expense record.' });
    }
  }
}

module.exports = { ExpenseController };
