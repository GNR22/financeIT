const { BudgetController } = require('../src/controllers/BudgetController');
const { sendJson } = require('../lib/http');

const controller = new BudgetController();

/**
 * Full REST CRUD endpoint for budget records (/api/budgets).
 */
module.exports = async function handler(req, res) {
  switch (req.method) {
    case 'GET':
      return controller.listJson(req, res);
    case 'POST':
      return controller.create(req, res, { json: true });
    case 'PUT':
      return controller.update(req, res);
    case 'DELETE':
      return controller.remove(req, res);
    default:
      res.setHeader('Allow', 'GET, POST, PUT, DELETE');
      return sendJson(res, 405, { error: 'Method Not Allowed' });
  }
};
