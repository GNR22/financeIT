/**
 * Strategy Pattern:
 * Encapsulates interchangeable budget breakdown algorithms (Daily, Weekly, Monthly)
 * so new frequencies can be added without modifying controller or repository code.
 */
class BudgetCalculationStrategy {
  calculate(_amount) {
    throw new Error('Concrete strategy must implement calculate(amount)');
  }
}

class DailyBudgetStrategy extends BudgetCalculationStrategy {
  calculate(amount) {
    return {
      perday: amount,
      perweek: amount * 7,
      permonth: amount * 30,
    };
  }
}

class WeeklyBudgetStrategy extends BudgetCalculationStrategy {
  calculate(amount) {
    return {
      perday: amount / 7,
      perweek: amount,
      permonth: amount * 4,
    };
  }
}

class MonthlyBudgetStrategy extends BudgetCalculationStrategy {
  calculate(amount) {
    return {
      perday: amount / 30,
      perweek: amount / 4.33,
      permonth: amount,
    };
  }
}

const STRATEGIES = {
  day: DailyBudgetStrategy,
  daily: DailyBudgetStrategy,
  perday: DailyBudgetStrategy,
  week: WeeklyBudgetStrategy,
  weekly: WeeklyBudgetStrategy,
  perweek: WeeklyBudgetStrategy,
  month: MonthlyBudgetStrategy,
  monthly: MonthlyBudgetStrategy,
  permonth: MonthlyBudgetStrategy,
};

/**
 * Strategy Context: delegates budget calculation to the active strategy instance.
 */
class BudgetCalculator {
  constructor(strategy) {
    this.setStrategy(strategy);
  }

  static forFrequency(frequency) {
    const key = typeof frequency === 'string' ? frequency.trim().toLowerCase() : '';
    const StrategyClass = STRATEGIES[key];
    if (!StrategyClass) {
      throw new Error(`Unsupported budget frequency: "${frequency}". Use day, week, or month.`);
    }
    return new BudgetCalculator(new StrategyClass());
  }

  setStrategy(strategy) {
    if (!(strategy instanceof BudgetCalculationStrategy)) {
      throw new Error('Strategy must extend BudgetCalculationStrategy.');
    }
    this.strategy = strategy;
  }

  calculate(amount) {
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      throw new Error('Budget amount must be a positive number.');
    }
    const raw = this.strategy.calculate(numeric);
    return {
      perday: Number(raw.perday.toFixed(2)),
      perweek: Number(raw.perweek.toFixed(2)),
      permonth: Number(raw.permonth.toFixed(2)),
    };
  }
}

module.exports = {
  BudgetCalculationStrategy,
  DailyBudgetStrategy,
  WeeklyBudgetStrategy,
  MonthlyBudgetStrategy,
  BudgetCalculator,
};
