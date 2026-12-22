// Turns what an owner typed into the value to store, and stored entries into a spreadsheet file.

export function parseValue(text: string): string | number {
  const value = text.trim();
  const number = Number(value);
  return value !== "" && Number.isFinite(number) && !/^0[0-9]|^[+]/.test(value) && value.length < 12 && !/^[6-9][0-9]{9}$/.test(value) ? number : value;
}

type Row = Record<string, string | number | boolean | null>;

const cell = (value: Row[string] | undefined) => {
  const text = String(value ?? "");
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

export function toCsv(columns: string[], rows: Row[]): string {
  return `\uFEFF${[columns.map(cell), ...rows.map((row) => columns.map((column) => cell(row[column])))].map((line) => line.join(",")).join("\r\n")}`;
}
