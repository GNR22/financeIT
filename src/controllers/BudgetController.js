const { BudgetRepository } = require('../repositories/BudgetRepository');
const { parseBody, parseRecordId, sendText, sendJson, escapeHtml } = require('../../lib/http');

function formatCurrency(value) {
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function calculateBreakdown(amountInput, frequencyInput) {
  const amount = Number(amountInput);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Budget amount must be a positive number.');
  }

  const frequency = typeof frequencyInput === 'string' ? frequencyInput.trim().toLowerCase() : '';
  let perday = 0;
  let perweek = 0;
  let permonth = 0;

  switch (frequency) {
    case 'day':
    case 'daily':
    case 'perday':
      perday = amount;
      perweek = amount * 7;
      permonth = amount * 30;
      break;
    case 'week':
    case 'weekly':
    case 'perweek':
      perday = amount / 7;
      perweek = amount;
      permonth = amount * 4;
      break;
    case 'month':
    case 'monthly':
    case 'permonth':
      perday = amount / 30;
      perweek = amount / 4.33;
      permonth = amount;
      break;
    default:
      throw new Error(`Unsupported budget frequency: "${frequencyInput}". Use day, week, or month.`);
  }

  return {
    perday: Number(perday.toFixed(2)),
    perweek: Number(perweek.toFixed(2)),
    permonth: Number(permonth.toFixed(2)),
  };
}

function resolveBudgetValues(body) {
  if (body.amount !== undefined && body.frequency !== undefined) {
    return calculateBreakdown(body.amount, body.frequency);
  }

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
    throw new Error('Invalid budget amounts.');
  }

  return {
    perday: Number(perday.toFixed(2)),
    perweek: Number(perweek.toFixed(2)),
    permonth: Number(permonth.toFixed(2)),
  };
}

class BudgetController {
  constructor(repository = new BudgetRepository()) {
    this.repository = repository;
  }

  async listJson(_req, res) {
    try {
      const rows = await this.repository.findAll();
      return sendJson(res, 200, rows);
    } catch (err) {
      console.error('BudgetController.listJson error:', err);
      return sendJson(res, 500, { error: 'Failed to load budget history.' });
    }
  }

  async listHtml(_req, res) {
    try {
      const rows = await this.repository.findAll();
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
      console.error('BudgetController.listHtml error:', err);
      return sendText(
        res,
        500,
        "<tr><td colspan='4'>Failed to load budget history</td></tr>",
        'text/html; charset=utf-8'
      );
    }
  }

  async create(req, res, { json = false } = {}) {
    try {
      const body = await parseBody(req);
      let values;
      try {
        values = resolveBudgetValues(body);
      } catch (validationErr) {
        return json
          ? sendJson(res, 400, { error: validationErr.message })
          : sendText(res, 400, `Error: ${validationErr.message}`);
      }

      const created = await this.repository.create(values);
      return json
        ? sendJson(res, 201, { message: 'Transaction saved!', data: created })
        : sendText(res, 200, 'Transaction saved!');
    } catch (err) {
      console.error('BudgetController.create error:', err);
      return json
        ? sendJson(res, 500, { error: 'Error saving transaction.' })
        : sendText(res, 500, 'Error saving transaction.');
    }
  }

  async update(req, res) {
    try {
      const body = await parseBody(req);
      const id = parseRecordId(req, body);
      if (!id) {
        return sendJson(res, 400, { error: 'Valid budget ID is required.' });
      }

      let values;
      try {
        values = resolveBudgetValues(body);
      } catch (validationErr) {
        return sendJson(res, 400, { error: validationErr.message });
      }

      const updated = await this.repository.update(id, values);
      if (!updated) {
        return sendJson(res, 404, { error: 'Budget record not found.' });
      }

      return sendJson(res, 200, { message: 'Budget updated successfully.', data: updated });
    } catch (err) {
      console.error('BudgetController.update error:', err);
      return sendJson(res, 500, { error: 'Failed to update budget record.' });
    }
  }

  async remove(req, res) {
    try {
      const id = parseRecordId(req);
      if (!id) {
        return sendJson(res, 400, { error: 'Valid budget ID is required.' });
      }

      const deleted = await this.repository.delete(id);
      if (!deleted) {
        return sendJson(res, 404, { error: 'Budget record not found.' });
      }

      return sendJson(res, 200, { message: 'Budget deleted successfully.', id });
    } catch (err) {
      console.error('BudgetController.remove error:', err);
      return sendJson(res, 500, { error: 'Failed to delete budget record.' });
    }
  }
}

module.exports = { BudgetController, calculateBreakdown };
