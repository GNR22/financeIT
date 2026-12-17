const { BaseRepository } = require('./BaseRepository');

/**
 * Repository Pattern (Concrete Repository for public.budget):
 * Encapsulates all SQL CRUD operations on the budget table.
 */
class BudgetRepository extends BaseRepository {
  async findAll() {
    const { rows } = await this.db.query(
      'SELECT id, perday, perweek, permonth FROM public.budget ORDER BY id ASC'
    );
    return rows;
  }

  async findById(id) {
    const { rows } = await this.db.query(
      'SELECT id, perday, perweek, permonth FROM public.budget WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async create({ perday, perweek, permonth }) {
    const { rows } = await this.db.query(
      `INSERT INTO public.budget (perday, perweek, permonth)
       VALUES ($1, $2, $3)
       RETURNING id, perday, perweek, permonth`,
      [Number(perday).toFixed(2), Number(perweek).toFixed(2), Number(permonth).toFixed(2)]
    );
    return rows[0];
  }

  async update(id, { perday, perweek, permonth }) {
    const { rows } = await this.db.query(
      `UPDATE public.budget
       SET perday = $1, perweek = $2, permonth = $3
       WHERE id = $4
       RETURNING id, perday, perweek, permonth`,
      [Number(perday).toFixed(2), Number(perweek).toFixed(2), Number(permonth).toFixed(2), id]
    );
    return rows[0] || null;
  }

  async delete(id) {
    const { rows } = await this.db.query(
      'DELETE FROM public.budget WHERE id = $1 RETURNING id',
      [id]
    );
    return rows.length > 0;
  }
}

module.exports = { BudgetRepository };
