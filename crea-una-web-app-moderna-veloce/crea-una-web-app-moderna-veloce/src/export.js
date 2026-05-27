(function () {
  const headers = [
    "Data",
    "Articolo",
    "Lotto",
    "Quantita",
    "Tipo uscita",
    "Cliente",
    "Note",
    "Operatore",
    "Data e ora inserimento",
  ];

  const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
  const csvCell = (value) => `"${normalize(value).replace(/"/g, '""')}"`;
  const htmlCell = (value) =>
    normalize(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const rowValues = (record) => [
    record.data,
    record.articolo,
    record.lotto,
    record.quantita,
    record.tipoUscita,
    record.cliente,
    record.note,
    `${record.operatore?.nome || ""} ${record.operatore?.cognome || ""}`,
    new Date(record.createdAt).toLocaleString("it-IT"),
  ];

  const downloadBlob = (content, filename, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  window.VerdeBellaExport = {
    toCsv(records) {
      const lines = [headers.map(csvCell).join(";")];
      records.forEach((record) => lines.push(rowValues(record).map(csvCell).join(";")));
      downloadBlob(lines.join("\n"), "registro-uscite-verde-bella.csv", "text/csv;charset=utf-8");
    },
    toExcel(records) {
      const rows = records
        .map((record) => `<tr>${rowValues(record).map((value) => `<td>${htmlCell(value)}</td>`).join("")}</tr>`)
        .join("");
      const table = `<!doctype html><html><head><meta charset="UTF-8"></head><body><table><thead><tr>${headers
        .map((header) => `<th>${htmlCell(header)}</th>`)
        .join("")}</tr></thead><tbody>${rows}</tbody></table></body></html>`;
      downloadBlob(table, "registro-uscite-verde-bella.xls", "application/vnd.ms-excel;charset=utf-8");
    },
  };
})();
