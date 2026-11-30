-- =====================================================================
-- Monee - Personal Finance Management
-- Schema MySQL 8+ / MariaDB 10.4+ (XAMPP juga bisa)
--
-- Cara pakai (pilih salah satu):
--   1) npm run db:setup        (dari folder backend)
--   2) mysql -u root -p < database/schema.sql
--   3) Import lewat phpMyAdmin
--
-- Catatan desain saldo:
--   Tidak ada kolom "saldo" yang disimpan. Saldo selalu dihitung dari
--   transaksi, sehingga saldo awal bulan = hasil seluruh transaksi
--   sebelum bulan itu (otomatis diteruskan, tanpa saldo ganda).
-- =====================================================================

CREATE DATABASE IF NOT EXISTS monee_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE monee_db;

-- ---------------------------------------------------------------------
-- Pengguna
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Pemasukan (uang jajan, gaji magang, pemberian, beasiswa, lainnya)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS incomes (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  source      VARCHAR(30) NOT NULL,
  amount      DECIMAL(15,2) NOT NULL,
  income_date DATE NOT NULL,
  note        VARCHAR(255) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_incomes_user_date (user_id, income_date),
  CONSTRAINT fk_incomes_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Pengeluaran
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expenses (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED NOT NULL,
  category     VARCHAR(30) NOT NULL,
  amount       DECIMAL(15,2) NOT NULL,
  expense_date DATE NOT NULL,
  note         VARCHAR(255) NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_expenses_user_date (user_id, expense_date),
  KEY idx_expenses_user_category (user_id, category),
  CONSTRAINT fk_expenses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Utang / Piutang
--   type = 'utang'   -> saya berutang ke orang lain
--   type = 'piutang' -> orang lain berutang ke saya
-- Mencatat utang/piutang TIDAK mengubah saldo. Hanya pembayaran yang
-- mengubah saldo (lihat debt_payments).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS debts (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id            INT UNSIGNED NOT NULL,
  person_name        VARCHAR(100) NOT NULL,
  type               VARCHAR(10) NOT NULL,
  total_amount       DECIMAL(15,2) NOT NULL,
  installment_amount DECIMAL(15,2) NULL,
  due_date           DATE NULL,
  note               VARCHAR(255) NULL,
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_debts_user (user_id, type),
  CONSTRAINT fk_debts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Pembayaran / cicilan utang & piutang
--   Pembayaran utang   -> mengurangi saldo
--   Penerimaan piutang -> menambah saldo
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS debt_payments (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  debt_id      BIGINT UNSIGNED NOT NULL,
  user_id      INT UNSIGNED NOT NULL,
  amount       DECIMAL(15,2) NOT NULL,
  payment_date DATE NOT NULL,
  note         VARCHAR(255) NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_debt_payments_user_date (user_id, payment_date),
  KEY idx_debt_payments_debt (debt_id),
  CONSTRAINT fk_debt_payments_debt FOREIGN KEY (debt_id) REFERENCES debts (id) ON DELETE CASCADE,
  CONSTRAINT fk_debt_payments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Anggaran per kategori per bulan (budget_month = 'YYYY-MM')
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS budgets (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  category   VARCHAR(30) NOT NULL,
  budget_month CHAR(7) NOT NULL,
  amount     DECIMAL(15,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_budgets_user_category_month (user_id, category, budget_month),
  CONSTRAINT fk_budgets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
