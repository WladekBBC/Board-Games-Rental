/**
 * Environment of the end-to-end tests.
 * The tests need a running MySQL server (e.g. `docker compose up db`)
 * and use a separate database that is recreated on every run.
 */
process.env.DB_HOST ??= "127.0.0.1";
process.env.DB_PORT ??= "3306";
process.env.DB_USER ??= "root";
process.env.DB_PASS ??= "root";
process.env.DB_NAME = process.env.E2E_DB_NAME ?? "rental_e2e";
process.env.DB_SYNCHRONIZE = "true";
process.env.JWT_SEC = "e2e-test-secret-with-at-least-32-chars";
process.env.AD_EMAIL = "admin@e2e.test";
process.env.AD_PASS = "admin-pass";
