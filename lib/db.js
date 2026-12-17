const { DatabaseConnection, loadLocalEnv } = require('../src/patterns/DatabaseConnection');

function getPool() {
  return DatabaseConnection.getInstance().getPool();
}

module.exports = { DatabaseConnection, getPool, loadLocalEnv };
