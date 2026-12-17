// A CSV file (as Excel saves it) turned into roster lines: "code<TAB>name<TAB>department" (the first three columns: Employee ID,
// Name, Dept), or the one column as it is. The delimiter is the one
// the first line uses most (tab, semicolon or comma, outside quotes); quoted fields may hold the delimiter and "" for a quote.
// A header line ("Code", "Mã", "STT", "ID"...) is left out.

const DELIMITERS = ["\t", ";", ","] as const;
const HEADER = /^(code|mã|ma|stt|id|số|employee)(?=\s|$)/i;

function countOutsideQuotes(line: string, delimiter: string): number {
  let count = 0;
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === delimiter && !quoted) count++;
  }
  return count;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      fields.push(field);
      field = "";
    } else field += char;
  }
  fields.push(field);
  return fields.map((value) => value.trim());
}

export function csvToRoster(text: string): string {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/).filter((line) => line.trim() !== "");
  if (!lines.length) return "";
  const delimiter = DELIMITERS.reduce((best, candidate) => (countOutsideQuotes(lines[0], candidate) > countOutsideQuotes(lines[0], best) ? candidate : best));
  // A row keeps its empty columns (no name, but a department), up to the last one filled.
  const rows = lines
    .map((line) => {
      const fields = splitCsvLine(line, delimiter).slice(0, 3);
      while (fields.length && !fields.at(-1)) fields.pop();
      return fields;
    })
    .filter((fields) => fields.length > 0);
  if (rows.length && HEADER.test(rows[0][0])) rows.shift();
  return rows.map((fields) => fields.join("\t")).join("\n");
}

// Excel's own files cannot be read here; the user saves them as CSV first.
export const isExcelFile = (file: File) => /\.(xlsx|xlsm|xls)$/i.test(file.name);
