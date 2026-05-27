(function () {
  const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

  const parseCsv = (text) => {
    const delimiter = text.includes(";") ? ";" : ",";
    const rows = [];
    let row = [];
    let cell = "";
    let quoted = false;

    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      const next = text[index + 1];
      if (char === '"' && quoted && next === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === delimiter && !quoted) {
        row.push(cell);
        cell = "";
      } else if ((char === "\n" || char === "\r") && !quoted) {
        if (char === "\r" && next === "\n") index += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += char;
      }
    }

    if (cell || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows;
  };

  const pickArticleColumn = (rows) => {
    const cleanRows = rows
      .map((row) => row.map(normalize))
      .filter((row) => row.some(Boolean));
    if (!cleanRows.length) return [];

    const header = cleanRows[0].map((cell) => cell.toLowerCase());
    const headerIndex = header.findIndex((cell) =>
      ["articolo", "articoli", "prodotto", "prodotto/articolo", "descrizione", "nome", "varieta", "varieta articolo"].some((word) =>
        cell.includes(word)
      )
    );

    const startRow = headerIndex >= 0 ? 1 : 0;
    let columnIndex = headerIndex;
    if (columnIndex < 0) {
      const maxColumns = Math.max(...cleanRows.map((row) => row.length));
      const scores = Array.from({ length: maxColumns }, (_, index) =>
        cleanRows.reduce((score, row) => score + (normalize(row[index]).length > 1 ? 1 : 0), 0)
      );
      columnIndex = scores.indexOf(Math.max(...scores));
    }

    return [...new Set(cleanRows.slice(startRow).map((row) => normalize(row[columnIndex])).filter((value) => value.length > 1))];
  };

  const readText = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Non riesco a leggere il file."));
      reader.readAsText(file);
    });

  const readArrayBuffer = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Non riesco a leggere il file."));
      reader.readAsArrayBuffer(file);
    });

  const unzipXlsx = async (buffer) => {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    let eocd = -1;
    for (let index = bytes.length - 22; index >= Math.max(0, bytes.length - 66000); index -= 1) {
      if (view.getUint32(index, true) === 0x06054b50) {
        eocd = index;
        break;
      }
    }
    if (eocd < 0) throw new Error("File Excel non valido.");

    const entries = {};
    let offset = view.getUint32(eocd + 16, true);
    const total = view.getUint16(eocd + 10, true);

    for (let entry = 0; entry < total; entry += 1) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const method = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const name = new TextDecoder().decode(bytes.slice(offset + 46, offset + 46 + nameLength));
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const data = bytes.slice(dataStart, dataStart + compressedSize);
      entries[name] = { method, data };
      offset += 46 + nameLength + extraLength + commentLength;
    }

    const inflate = async (entry) => {
      if (!entry) return "";
      if (entry.method === 0) return new TextDecoder().decode(entry.data);
      if (entry.method !== 8 || !window.DecompressionStream) {
        throw new Error("Questo browser non supporta la lettura diretta di questo Excel. Salvalo come CSV e importalo.");
      }
      const stream = new Blob([entry.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return await new Response(stream).text();
    };

    return {
      sharedStrings: await inflate(entries["xl/sharedStrings.xml"]),
      sheet: await inflate(entries["xl/worksheets/sheet1.xml"]),
    };
  };

  const parseXlsx = async (file) => {
    const { sharedStrings, sheet } = await unzipXlsx(await readArrayBuffer(file));
    const parser = new DOMParser();
    const sharedDoc = parser.parseFromString(sharedStrings || "<sst></sst>", "application/xml");
    const strings = Array.from(sharedDoc.getElementsByTagName("si")).map((item) =>
      normalize(Array.from(item.getElementsByTagName("t")).map((node) => node.textContent || "").join(""))
    );
    const sheetDoc = parser.parseFromString(sheet, "application/xml");
    const rows = Array.from(sheetDoc.getElementsByTagName("row")).map((rowNode) => {
      const row = [];
      Array.from(rowNode.getElementsByTagName("c")).forEach((cell) => {
        const reference = cell.getAttribute("r") || "A1";
        const letters = reference.replace(/[0-9]/g, "");
        const column = letters.split("").reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
        const type = cell.getAttribute("t");
        const raw = cell.getElementsByTagName("v")[0]?.textContent || "";
        const inline = cell.getElementsByTagName("is")[0]?.textContent || "";
        row[column] = type === "s" ? strings[Number(raw)] || "" : type === "inlineStr" ? inline : raw;
      });
      return row;
    });
    return rows;
  };

  window.VerdeBellaArticleImport = {
    async fromFile(file) {
      const name = file.name.toLowerCase();
      let rows;
      if (name.endsWith(".xlsx")) {
        rows = await parseXlsx(file);
      } else {
        const text = await readText(file);
        if (name.endsWith(".xls") && text.includes("<table")) {
          const doc = new DOMParser().parseFromString(text, "text/html");
          rows = Array.from(doc.querySelectorAll("tr")).map((row) =>
            Array.from(row.querySelectorAll("th,td")).map((cell) => cell.textContent || "")
          );
        } else {
          rows = parseCsv(text);
        }
      }

      const articles = pickArticleColumn(rows);
      if (!articles.length) throw new Error("Non ho trovato una colonna articoli leggibile nel file.");
      return articles;
    },
  };
})();
