"use client";

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toExportRows(items = []) {
  return items.map((item) => ({
    Date: item.iso_date || item.date || "",
    Type: item.type || "",
    Amount: Number(item.amount) || 0,
    Payee: item.payee || "",
    Note: item.note || "",
    Category: item.category || "",
    Subcategory: item.subcategory || "",
    Wallet: item.wallet || "",
    ToWallet: item.to_wallet || "",
    Tags: Array.isArray(item.tags) ? item.tags.join(", ") : "",
  }));
}

export function exportTransactionsAsCsv(items, filename = "transactions.csv") {
  const rows = toExportRows(items);
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val) => {
    const str = String(val ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(",")),
  ].join("\n");
  triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8;" }), filename);
}

export async function exportTransactionsAsXlsx(items, filename = "transactions.xlsx") {
  const rows = toExportRows(items);
  if (rows.length === 0) return;
  const XLSX = await import("xlsx");
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");
  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  triggerDownload(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    filename
  );
}

export function exportTransactionsAsJson(items, filename = "transactions.json") {
  const rows = toExportRows(items);
  if (rows.length === 0) return;
  const json = JSON.stringify(rows, null, 2);
  triggerDownload(new Blob([json], { type: "application/json" }), filename);
}
