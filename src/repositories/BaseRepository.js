const { DatabaseConnection } = require('../patterns/DatabaseConnection');

/**
 * Repository Pattern (Abstract Base Repository):
 * Defines the standard data-access contract separating PostgreSQL queries from
 * controllers and HTTP handlers.
 */
class BaseRepository {
  constructor(db = DatabaseConnection.getInstance()) {
    if (new.target === BaseRepository) {
      throw new Error('BaseRepository is abstract and cannot be instantiated directly.');
    }
    this.db = db;
  }

  async findAll() {
    throw new Error('findAll() must be implemented by subclass');
  }

  async findById(_id) {
    throw new Error('findById(id) must be implemented by subclass');
  }

  async create(_data) {
    throw new Error('create(data) must be implemented by subclass');
  }

  async update(_id, _data) {
    throw new Error('update(id, data) must be implemented by subclass');
  }

  async delete(_id) {
    throw new Error('delete(id) must be implemented by subclass');
  }
}

module.exports = { BaseRepository };
