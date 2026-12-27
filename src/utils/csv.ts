type Cell = string | number | null | undefined;

const toCell = (value: Cell): string => {
  if (typeof value === "number") return String(value);
  let text = String(value ?? "");
  // Stop spreadsheets from running user-entered text as a formula
  if (/^[=+\-@\t\r]/.test(text) && !/^\+?[\d\s-]+$/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

/** Saves rows as a CSV file that Excel opens with Sinhala text intact */
export function downloadCsv(name: string, rows: Cell[][]): void {
  const text = "\uFEFF" + rows.map((row) => row.map(toCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
