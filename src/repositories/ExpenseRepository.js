const { BaseRepository } = require('./BaseRepository');

/**
 * Repository Pattern (Concrete Repository for public.expenses):
 * Encapsulates all SQL CRUD operations on the expenses table.
 */
class ExpenseRepository extends BaseRepository {
  async findAll() {
    const { rows } = await this.db.query(
      `SELECT id, "Expenses", "Price", TO_CHAR("Date", 'YYYY-MM-DD') AS "Date"
       FROM public.expenses
       ORDER BY "Date" ASC, id ASC`
    );
    return rows;
  }

  async findById(id) {
    const { rows } = await this.db.query(
      `SELECT id, "Expenses", "Price", TO_CHAR("Date", 'YYYY-MM-DD') AS "Date"
       FROM public.expenses
       WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async create({ item, amount, date }) {
    const { rows } = await this.db.query(
      `INSERT INTO public.expenses ("Expenses", "Price", "Date")
       VALUES ($1, $2, $3)
       RETURNING id, "Expenses", "Price", TO_CHAR("Date", 'YYYY-MM-DD') AS "Date"`,
      [item, Number(amount).toFixed(2), date]
    );
    return rows[0];
  }

  async update(id, { item, amount, date }) {
    const { rows } = await this.db.query(
      `UPDATE public.expenses
       SET "Expenses" = $1, "Price" = $2, "Date" = $3
       WHERE id = $4
       RETURNING id, "Expenses", "Price", TO_CHAR("Date", 'YYYY-MM-DD') AS "Date"`,
      [item, Number(amount).toFixed(2), date, id]
    );
    return rows[0] || null;
  }

  async delete(id) {
    const { rows } = await this.db.query(
      'DELETE FROM public.expenses WHERE id = $1 RETURNING id',
      [id]
    );
    return rows.length > 0;
  }
}

module.exports = { ExpenseRepository };
