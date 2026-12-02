import "server-only";

/**
 * Minimal RFC 4180 CSV parser.
 * Handles: UTF-8 BOM, quoted fields containing commas, escaped quotes ("") and line breaks,
 * CRLF / LF / CR line endings, and a missing final newline.
 */
export function parseCsv(input: string): string[][] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldStarted = false; // true once the current field has any content or quotes
  let i = 0;
  const n = text.length;

  const endField = () => {
    row.push(field);
    field = "";
    fieldStarted = false;
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  while (i < n) {
    const c = text[i]!;

    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      if (c === "\r") {
        // Normalize line breaks inside quoted fields to \n.
        field += "\n";
        i += text[i + 1] === "\n" ? 2 : 1;
        continue;
      }
      field += c;
      i++;
      continue;
    }

    if (c === '"' && !fieldStarted) {
      inQuotes = true;
      fieldStarted = true;
      i++;
      continue;
    }
    if (c === ",") {
      endField();
      i++;
      continue;
    }
    if (c === "\n" || c === "\r") {
      endRow();
      i += c === "\r" && text[i + 1] === "\n" ? 2 : 1;
      continue;
    }
    field += c;
    fieldStarted = true;
    i++;
  }

  if (fieldStarted || field.length > 0 || row.length > 0) endRow();
  return rows;
}

/** "Price Full", " price-full ", "PRICE_FULL" -> "price_full". */
export function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

/**
 * Turns parsed rows into objects keyed by the header row (normalized: trimmed, lower-case,
 * spaces/dashes as "_", so a header typed "Price Full" still maps to price_full).
 * Completely blank rows are dropped. `rowNumber` matches the row number shown in Google Sheets.
 */
export function csvToRecords(rows: string[][]): { headers: string[]; records: { rowNumber: number; data: Record<string, string> }[] } {
  const [headerRow, ...body] = rows;
  if (!headerRow) return { headers: [], records: [] };
  const headers = headerRow.map(normalizeHeader);
  const records: { rowNumber: number; data: Record<string, string> }[] = [];
  body.forEach((cells, index) => {
    if (cells.every((c) => c.trim() === "")) return;
    const data: Record<string, string> = {};
    headers.forEach((h, col) => {
      if (h && !(h in data)) data[h] = cells[col] ?? "";
    });
    records.push({ rowNumber: index + 2, data });
  });
  return { headers, records };
}
