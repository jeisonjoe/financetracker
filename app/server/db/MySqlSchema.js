import { MySqlClient } from "./MySqlClient.js";

const globalForSchema = globalThis;

/**
 * Ensures new fund-planning tables and columns exist in MySQL/MariaDB.
 * Runs once per process and is safe to call repeatedly.
 */
export class MySqlSchema {
  static async ensure() {
    if (globalForSchema.__fintrackMysqlSchemaReady) return;
    if (globalForSchema.__fintrackMysqlSchemaPromise) {
      return globalForSchema.__fintrackMysqlSchemaPromise;
    }

    globalForSchema.__fintrackMysqlSchemaPromise = MySqlSchema._applyMigrations()
      .then(() => {
        globalForSchema.__fintrackMysqlSchemaReady = true;
      })
      .finally(() => {
        globalForSchema.__fintrackMysqlSchemaPromise = null;
      });

    return globalForSchema.__fintrackMysqlSchemaPromise;
  }

  static async _applyMigrations() {
    // 1. Add opening_balance column to wallets if missing
    const walletCols = await MySqlClient.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'wallets' AND COLUMN_NAME = 'opening_balance'`
    );
    if (walletCols.length === 0) {
      await MySqlClient.execute(
        "ALTER TABLE wallets ADD COLUMN opening_balance BIGINT NOT NULL DEFAULT 0"
      );
    }

    // 2. Extend transactions.type ENUM to include 'transfer' if needed
    const txTypeCols = await MySqlClient.query(
      `SELECT COLUMN_TYPE FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'transactions' AND COLUMN_NAME = 'type'`
    );
    const columnType = String(txTypeCols[0]?.COLUMN_TYPE || "").toLowerCase();
    if (columnType && !columnType.includes("'transfer'")) {
      await MySqlClient.execute(
        "ALTER TABLE transactions MODIFY COLUMN type ENUM('income', 'expense', 'transfer') NOT NULL DEFAULT 'expense'"
      );
    }

    // 3. Create fund_goals table
    await MySqlClient.execute(`
      CREATE TABLE IF NOT EXISTS fund_goals (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        name VARCHAR(150) NOT NULL,
        target_amount BIGINT NOT NULL DEFAULT 0,
        current_amount BIGINT NOT NULL DEFAULT 0,
        monthly_contribution BIGINT NOT NULL DEFAULT 0,
        target_date VARCHAR(32) NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'general',
        priority VARCHAR(20) NOT NULL DEFAULT 'medium',
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_fund_goals_user (user_id)
      )
    `);

    // 4. Create recurring_items table
    await MySqlClient.execute(`
      CREATE TABLE IF NOT EXISTS recurring_items (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        title VARCHAR(150) NOT NULL,
        type ENUM('income', 'expense') NOT NULL DEFAULT 'expense',
        amount BIGINT NOT NULL DEFAULT 0,
        frequency VARCHAR(20) NOT NULL DEFAULT 'monthly',
        next_due_date VARCHAR(32) NOT NULL,
        category VARCHAR(150) NOT NULL DEFAULT 'Bills & Utilities',
        wallet VARCHAR(150) NOT NULL DEFAULT 'Cash',
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        auto_reserve TINYINT(1) NOT NULL DEFAULT 1,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_recurring_user_due (user_id, next_due_date)
      )
    `);

    // 5. Create fund_plans table (one plan per user)
    await MySqlClient.execute(`
      CREATE TABLE IF NOT EXISTS fund_plans (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id CHAR(36) NOT NULL UNIQUE,
        monthly_income_target BIGINT NOT NULL DEFAULT 0,
        needs_percent INT NOT NULL DEFAULT 50,
        wants_percent INT NOT NULL DEFAULT 30,
        savings_percent INT NOT NULL DEFAULT 20,
        reserve_buffer BIGINT NOT NULL DEFAULT 0,
        category_buckets JSON NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // 6. Add parent_id to categories for subcategory hierarchy if missing
    const catCols = await MySqlClient.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'categories' AND COLUMN_NAME = 'parent_id'`
    );
    if (catCols.length === 0) {
      await MySqlClient.execute(
        "ALTER TABLE categories ADD COLUMN parent_id BIGINT UNSIGNED NULL DEFAULT NULL AFTER user_id, ADD INDEX idx_categories_parent (parent_id)"
      );
    }

    // 7. Add credit_limit, statement_day, due_day to wallets if missing
    const creditCols = await MySqlClient.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'wallets' AND COLUMN_NAME = 'credit_limit'`
    );
    if (creditCols.length === 0) {
      await MySqlClient.execute(
        "ALTER TABLE wallets ADD COLUMN credit_limit BIGINT NOT NULL DEFAULT 0, ADD COLUMN statement_day INT NULL DEFAULT NULL, ADD COLUMN due_day INT NULL DEFAULT NULL"
      );
    }

    // 8. Create user-configurable merchant_rules table
    await MySqlClient.execute(`
      CREATE TABLE IF NOT EXISTS merchant_rules (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        pattern VARCHAR(255) NOT NULL,
        match_type VARCHAR(20) NOT NULL DEFAULT 'contains',
        priority INT NOT NULL DEFAULT 10,
        category VARCHAR(150) NOT NULL,
        subcategory VARCHAR(150) NULL,
        payee VARCHAR(150) NULL,
        default_note VARCHAR(255) NULL,
        tags JSON NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_merchant_rules_user (user_id)
      )
    `);

    // 9. Add match_type and priority to merchant_rules if missing
    const ruleCols = await MySqlClient.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'merchant_rules' AND COLUMN_NAME = 'match_type'`
    );
    if (ruleCols.length === 0) {
      await MySqlClient.execute(
        "ALTER TABLE merchant_rules ADD COLUMN match_type VARCHAR(20) NOT NULL DEFAULT 'contains' AFTER pattern, ADD COLUMN priority INT NOT NULL DEFAULT 10 AFTER match_type"
      );
    }

    // 10. Upgrade monetary columns to DECIMAL(14,2) for fractional currency support
    const decimalTargets = [
      ["transactions", "amount"],
      ["wallets", "opening_balance"],
      ["wallets", "credit_limit"],
      ["categories", "monthly_budget"],
      ["fund_goals", "target_amount"],
      ["fund_goals", "current_amount"],
      ["fund_goals", "monthly_contribution"],
      ["recurring_items", "amount"],
      ["fund_plans", "monthly_income_target"],
      ["fund_plans", "reserve_buffer"],
    ];
    for (const [tableName, colName] of decimalTargets) {
      const cols = await MySqlClient.query(
        `SELECT DATA_TYPE FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [tableName, colName]
      );
      if (String(cols[0]?.DATA_TYPE || "").toLowerCase() === "bigint") {
        await MySqlClient.execute(
          `ALTER TABLE ${tableName} MODIFY COLUMN ${colName} DECIMAL(14, 2) NOT NULL DEFAULT 0.00`
        );
      }
    }

    // 11. Add rollover_enabled to categories if missing
    const rolloverCols = await MySqlClient.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'categories' AND COLUMN_NAME = 'rollover_enabled'`
    );
    if (rolloverCols.length === 0) {
      await MySqlClient.execute(
        "ALTER TABLE categories ADD COLUMN rollover_enabled TINYINT(1) NOT NULL DEFAULT 0 AFTER monthly_budget"
      );
    }

    // 12. Add payday_of_month and emergency_target_months to fund_plans if missing
    const paydayCols = await MySqlClient.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fund_plans' AND COLUMN_NAME = 'payday_of_month'`
    );
    if (paydayCols.length === 0) {
      await MySqlClient.execute(
        "ALTER TABLE fund_plans ADD COLUMN payday_of_month INT NOT NULL DEFAULT 1 AFTER reserve_buffer, ADD COLUMN emergency_target_months INT NOT NULL DEFAULT 6 AFTER payday_of_month"
      );
    }

    // 13. Add currency column to wallets for multi-currency support
    const walletCurrencyCols = await MySqlClient.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'wallets' AND COLUMN_NAME = 'currency'`
    );
    if (walletCurrencyCols.length === 0) {
      await MySqlClient.execute(
        "ALTER TABLE wallets ADD COLUMN currency VARCHAR(10) NOT NULL DEFAULT 'INR' AFTER type"
      );
    }
  }
}

