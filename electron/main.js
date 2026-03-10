import { app, BrowserWindow, ipcMain } from "electron";
import path from "path";
import { fileURLToPath } from "url";
import db from "./database.cjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createWindow() {
  const win = new BrowserWindow({
    width: 850,
    height: 630,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadURL("http://localhost:5173");
}

ipcMain.on("resize-window", (event, { width, height }) => {
  const win = BrowserWindow.getAllWindows()[0]; // assuming single window
  if (win) {
    win.setSize(width, height);
  }
});

ipcMain.on("add-invoice", (event, invoice) => {
  const stmt = db.prepare(`
    INSERT INTO invoices (invoice_number, company, date, total_amount, super, tax, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    invoice.invoice_number,
    invoice.company,
    invoice.date,
    invoice.total_amount,
    invoice.super,
    invoice.tax,
    invoice.notes
  );

  console.log("Invoice saved:", invoice);
});

// Get all invoices
ipcMain.on("get-invoices", (event) => {
  const invoices = db.prepare("SELECT * FROM invoices ORDER BY date DESC").all();
  event.sender.send("invoices-data", invoices);
});

ipcMain.on("add-company", (event, companyName) => {
  try {
    db.prepare("INSERT OR IGNORE INTO companies (name) VALUES (?)").run(companyName);
    console.log("Company added or already exists:", companyName);
  } catch (error) {
    console.error("Error adding company:", error);
  }
});

ipcMain.on("get-companies", (event) => {
  const companies = db.prepare("SELECT name FROM companies ORDER BY name ASC").all();
  event.sender.send("companies-data", companies.map(c => c.name));
});

app.whenReady().then(createWindow);