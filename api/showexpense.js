const { ExpenseController } = require('../src/controllers/ExpenseController');
const { sendJson } = require('../lib/http');

const controller = new ExpenseController();

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }
  return controller.list(req, res);
};
