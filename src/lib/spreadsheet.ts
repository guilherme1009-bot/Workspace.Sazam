import * as XLSX from "xlsx";
import type { CellData, CellValue } from "@/types/database";

export const DEFAULT_ROWS = 30;
export const DEFAULT_COLS = 12;
export const COL_HEADER_BASE = 26;

export type SheetData = CellData[][];

export function emptyCell(): CellData {
  return { v: null };
}

export function createEmptySheet(rows = DEFAULT_ROWS, cols = DEFAULT_COLS): SheetData {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => emptyCell())
  );
}

export function getCell(data: SheetData, row: number, col: number): CellData {
  if (!data[row] || !data[row][col]) return emptyCell();
  return data[row][col];
}

export function setCellValue(
  data: SheetData,
  row: number,
  col: number,
  value: CellValue
): SheetData {
  const next = data.map((r) => [...r]);
  while (next.length <= row) next.push(Array.from({ length: col + 1 }, () => emptyCell()));
  while (next[row].length <= col) next[row].push(emptyCell());
  next[row][col] = { v: value };
  return next;
}

export function colLabel(index: number): string {
  let label = "";
  let n = index;
  do {
    label = String.fromCharCode(65 + (n % COL_HEADER_BASE)) + label;
    n = Math.floor(n / COL_HEADER_BASE) - 1;
  } while (n >= 0);
  return label;
}

export function parseNumber(value: string): CellValue {
  if (value === "") return null;
  const trimmed = value.trim();
  if (trimmed !== "" && !isNaN(Number(trimmed)) && /^-?\d*\.?\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  return value;
}

export function exportToExcel(name: string, data: SheetData): void {
  const aoa: (string | number | null)[][] = data.map((row) =>
    row.map((cell) => cell.v ?? "")
  );
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31) || "Planilha");
  const safeName = (name || "planilha").replace(/[^\w\u00C0-\u017F\- ]/g, "").trim() || "planilha";
  XLSX.writeFile(wb, `${safeName}.xlsx`);
}
