const Database = require("better-sqlite3");
const path = require("path");
const { app } = require("electron");

// Use userData folder for the database (writable)
const dbPath = path.join(app.getPath("userData"), "database.db");

const db = new Database(dbPath);

// Create tables if they don't exist
db.prepare(`
CREATE TABLE IF NOT EXISTS companies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_number TEXT NOT NULL,
  company TEXT NOT NULL,
  date TEXT NOT NULL,
  total_amount REAL NOT NULL,
  super REAL NOT NULL,
  tax REAL NOT NULL,
  notes TEXT
)
`).run();

module.exports = db;