import { useState, useEffect, useMemo } from "react";

function InvoiceApp() {
  const [activeTab, setActiveTab] = useState("add");

  // Form state
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [company, setCompany] = useState("");
  const [companies, setCompanies] = useState([]);
  const [date, setDate] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [notes, setNotes] = useState("");

  // Calculated amounts
  const [superAmount, setSuperAmount] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  const [calculated, setCalculated] = useState(false);

  // Invoice list and filters
  const [invoices, setInvoices] = useState([]);
  const [filterCompany, setFilterCompany] = useState("");
  const [filterYear, setFilterYear] = useState("");

  const SUPER_RATE = 0.11;

  const calculateTax = (amount) => {
    let tax = 0;
    if (amount <= 350) tax = 0;
    else if (amount <= 865) tax = (amount - 350) * 0.19;
    else if (amount <= 2307) tax = (865 - 350) * 0.19 + (amount - 865) * 0.325;
    else if (amount <= 3461) tax = (865 - 350) * 0.19 + (2307 - 865) * 0.325 + (amount - 2307) * 0.37;
    else tax = (865 - 350) * 0.19 + (2307 - 865) * 0.325 + (3461 - 2307) * 0.37 + (amount - 3461) * 0.45;
    if (amount > 467) tax += amount * 0.02;
    return parseFloat(tax.toFixed(2));
  };

  useEffect(() => {
    window.api.onInvoicesData(setInvoices);
    window.api.getInvoices();
    window.api.onCompaniesData(setCompanies);
    window.api.getCompanies();
  }, []);

  const filteredInvoices = useMemo(() => {
    let temp = [...invoices];
    if (filterCompany) temp = temp.filter(inv => inv.company === filterCompany);
    if (filterYear) {
      temp = temp.filter(inv => {
        const invDate = new Date(inv.date);
        const [start, end] = filterYear.split("-").map(Number);
        const fyStart = new Date(start, 6, 1);
        const fyEnd = new Date(end, 5, 30);
        return invDate >= fyStart && invDate <= fyEnd;
      });
    }
    return temp;
  }, [invoices, filterCompany, filterYear]);

  const getExistingFinancialYears = () => {
    const yearsSet = new Set();
    invoices.forEach(inv => {
      const d = new Date(inv.date);
      let year = d.getFullYear();
      if (d.getMonth() < 6) year -= 1;
      yearsSet.add(`${year}-${year + 1}`);
    });
    return Array.from(yearsSet).sort((a, b) => {
      const [aStart] = a.split("-").map(Number);
      const [bStart] = b.split("-").map(Number);
      return bStart - aStart;
    });
  };

  const totalFilteredAmount = useMemo(() => {
    return filteredInvoices.reduce((sum, inv) => sum + inv.total_amount, 0);
  }, [filteredInvoices]);

  const handleCalculate = () => {
    const amount = parseFloat(totalAmount);
    if (!invoiceNumber || !company || !date || isNaN(amount)) {
      return alert("Please fill all required fields (Invoice Number, Company, Date, Total Amount)");
    }
    setSuperAmount(parseFloat((amount * SUPER_RATE).toFixed(2)));
    setTaxAmount(calculateTax(amount));
    setCalculated(true);
  };

  const handleAddInvoice = () => {
    const amount = parseFloat(totalAmount);
    if (!invoiceNumber || !company || !date || isNaN(amount)) return alert("Please fill all required fields");
    if (!companies.includes(company)) {
      window.api.addCompany(company);
      setCompanies(prev => [...prev, company]);
    }
    window.api.addInvoice({
      invoice_number: invoiceNumber,
      company,
      date,
      total_amount: amount,
      super: superAmount,
      tax: taxAmount,
      notes
    });
    setInvoiceNumber(""); setCompany(""); setDate(""); setTotalAmount(""); setNotes("");
    setSuperAmount(0); setTaxAmount(0); setCalculated(false);
    window.api.getInvoices();
  };

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", fontFamily: "Arial" }}>
      {/* Header + Tabs */}
      <header style={{
        position: "sticky", top: 0, zIndex: 100, backgroundColor: "#1d1d1d",
        borderBottom: "1px solid #111", padding: "20px", display: "flex",
        flexDirection: "column", alignItems: "center"
      }}>
        <h1 style={{ margin: 0, color: "#fff" }}>Invoice Tracker</h1>
        <div style={{ marginTop: "10px" }}>
          <button onClick={() => setActiveTab("add")} style={{ marginRight: "10px", fontWeight: activeTab === "add" ? "bold" : "normal" }}>Add Invoice</button>
          <button onClick={() => setActiveTab("list")} style={{ fontWeight: activeTab === "list" ? "bold" : "normal" }}>Invoice List</button>
        </div>
      </header>

      <main style={{
        flex: 1,
        overflowY: "auto",
        padding: "20px",
        width: "794px",
        display: "flex",
        justifyContent: activeTab === "add" ? "center" : "flex-start",
        alignItems: activeTab === "add" ? "center" : "flex-start", // center vertically
      }}>
        {/* Add Invoice Form */}
        {activeTab === "add" && (
          <div style={{
            backgroundColor: "#1f1f1f",
            padding: "30px",
            borderRadius: "12px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            maxWidth: "300px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}>
            <input placeholder="Invoice Number *" type="number" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} />
            <input list="company-list" placeholder="Company *" value={company} onChange={e => setCompany(e.target.value)} />
            <datalist id="company-list">{companies.map(c => <option key={c} value={c} />)}</datalist>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} />
            <input placeholder="Total Amount *" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} />
            <input placeholder="Notes" value={notes} onChange={e => setNotes(e.target.value)} />

            {!calculated && <button type="button" onClick={handleCalculate}>Calculate Super & Tax</button>}
            {calculated && (
              <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginTop: "10px" }}>
                <input value={`Super: $${superAmount}`} readOnly />
                <input value={`Tax: $${taxAmount}`} readOnly />
                <button type="button" onClick={handleAddInvoice}>Add Invoice to Database</button>
              </div>
            )}
          </div>
        )}

        {/* Invoice List */}
        {activeTab === "list" && (
          <div style={{
            width: "100%",  // stretch full width
            backgroundColor: "#1f1f1f",
            padding: "20px",
            borderRadius: "12px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)"
          }}>
            <div style={{ marginBottom: "10px", display: "flex", gap: "10px" }}>
              <select value={filterCompany} onChange={e => setFilterCompany(e.target.value)}>
                <option value="">All Companies</option>
                {companies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={filterYear} onChange={e => setFilterYear(e.target.value)}>
                <option value="">All Financial Years</option>
                {getExistingFinancialYears().map(fy => <option key={fy} value={fy}>{fy}</option>)}
              </select>
            </div>

            {filterCompany && filterYear && (
              <div style={{ marginBottom: "10px", fontWeight: "bold" }}>
                Total invoiced for {filterCompany} in {filterYear}: ${totalFilteredAmount.toFixed(2)}
              </div>
            )}

            <div style={{ overflowX: "auto" }}>
              <table border="1" cellPadding="5" style={{ borderCollapse: "collapse", width: "100%" }}>
                <thead>
                  <tr>
                    <th style={{ width: "10%" }}>Invoice #</th>
                    <th style={{ width: "15%" }}>Company</th>
                    <th style={{ width: "15%" }}>Date</th>
                    <th style={{ width: "10%" }}>Total</th>
                    <th style={{ width: "10%" }}>Super</th>
                    <th style={{ width: "10%" }}>Tax</th>
                    <th style={{ width: "30%" }}>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map(inv => (
                    <tr key={inv.id}>
                      <td>{inv.invoice_number}</td>
                      <td>{inv.company}</td>
                      <td>{inv.date}</td>
                      <td>{inv.total_amount.toFixed(2)}</td>
                      <td>{inv.super.toFixed(2)}</td>
                      <td>{inv.tax.toFixed(2)}</td>
                      <td>{inv.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default InvoiceApp;