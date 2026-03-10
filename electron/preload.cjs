const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  addInvoice: (invoice) => ipcRenderer.send("add-invoice", invoice),
  getInvoices: () => ipcRenderer.send("get-invoices"),
  onInvoicesData: (func) => ipcRenderer.on("invoices-data", (event, data) => func(data)),
  addCompany: (name) => ipcRenderer.send("add-company", name),
  getCompanies: () => ipcRenderer.send("get-companies"),
  onCompaniesData: (func) => ipcRenderer.on("companies-data", (event, data) => func(data)),
  resizeWindow: (width, height) => ipcRenderer.send("resize-window", { width, height })
});

console.log("Preload script loaded");