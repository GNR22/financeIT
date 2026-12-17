const { BudgetController } = require('../src/controllers/BudgetController');
const { sendText } = require('../lib/http');

const controller = new BudgetController();

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendText(res, 405, 'Method Not Allowed');
  }
  return controller.listHtml(req, res);
};
