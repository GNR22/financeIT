const { ExpenseController } = require('../src/controllers/ExpenseController');
const { sendJson } = require('../lib/http');

const controller = new ExpenseController();

/**
 * Full REST CRUD endpoint for expense records (/api/expenses).
 */
module.exports = async function handler(req, res) {
  switch (req.method) {
    case 'GET':
      return controller.list(req, res);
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
