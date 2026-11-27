export const COLUMN_COUNT = 10;

export interface ParsedColumn {
  index: number;
  name: string;
  items: string[];
}

export interface ParsedInput {
  firstRowIsHeader: boolean;
  columns: ParsedColumn[];
}

export interface SplitPart {
  partNumber: number; // 1..10
  items: string[];
  isMoved: boolean;
  movedToName: string;
}

export interface ProcessedColumn {
  index: number;
  name: string;
  originalCount: number;
  parts: SplitPart[]; // Part 1..10 of original column
  receivedFromName: string;
  receivedPart: string[];
  finalItems: string[]; // Parts 2..10 + received Part 1 at the end
}

export interface ProcessResult {
  firstRowIsHeader: boolean;
  columns: ProcessedColumn[];
}

export function parseTsvColumns(
  raw: string,
  firstRowIsHeader: boolean
): ParsedInput {
  const defaultNames = Array.from(
    { length: COLUMN_COUNT },
    (_, i) => `Col ${i + 1}`
  );

  const columns: ParsedColumn[] = defaultNames.map((name, index) => ({
    index,
    name,
    items: [],
  }));

  if (!raw || raw.trim() === '') {
    return { firstRowIsHeader, columns };
  }

  const lines = raw.split(/\r?\n/);
  const nonEmptyRows: string[][] = [];

  for (let i = 0; i < lines.length; i++) {
    const cells = lines[i].split('\t').map((cell) => cell.trim());
    if (cells.some((cell) => cell !== '')) {
      nonEmptyRows.push(cells);
    }
  }

  if (nonEmptyRows.length === 0) {
    return { firstRowIsHeader, columns };
  }

  let dataStartIndex = 0;

  if (firstRowIsHeader) {
    const headerRow = nonEmptyRows[0];
    for (let c = 0; c < COLUMN_COUNT; c++) {
      const headerCell = headerRow[c]?.trim();
      if (headerCell) {
        columns[c].name = headerCell;
      }
    }
    dataStartIndex = 1;
  }

  for (let r = dataStartIndex; r < nonEmptyRows.length; r++) {
    const row = nonEmptyRows[r];
    const limit = Math.min(row.length, COLUMN_COUNT);
    for (let c = 0; c < limit; c++) {
      const val = row[c];
      if (val !== '') {
        columns[c].items.push(val);
      }
    }
  }

  return { firstRowIsHeader, columns };
}

export function splitIntoTenParts(items: string[]): string[][] {
  const len = items.length;
  const baseSize = Math.floor(len / COLUMN_COUNT);
  const remainder = len % COLUMN_COUNT;
  const parts: string[][] = [];

  let cursor = 0;
  for (let i = 0; i < COLUMN_COUNT; i++) {
    const size = baseSize + (i < remainder ? 1 : 0);
    parts.push(items.slice(cursor, cursor + size));
    cursor += size;
  }

  return parts;
}

export function processColumns(parsed: ParsedInput): ProcessResult {
  const rawSplits = parsed.columns.map((col) => splitIntoTenParts(col.items));

  const columns: ProcessedColumn[] = parsed.columns.map((col, idx) => {
    const nextIdx = (idx + 1) % COLUMN_COUNT;
    const prevIdx = (idx + COLUMN_COUNT - 1) % COLUMN_COUNT;

    const nextName = parsed.columns[nextIdx].name;
    const prevName = parsed.columns[prevIdx].name;

    const ownParts = rawSplits[idx];
    const receivedPart = rawSplits[prevIdx][0];

    const parts: SplitPart[] = ownParts.map((partItems, partIdx) => ({
      partNumber: partIdx + 1,
      items: partItems,
      isMoved: partIdx === 0,
      movedToName: nextName,
    }));

    const finalItems: string[] = [];
    for (let p = 1; p < COLUMN_COUNT; p++) {
      const slice = ownParts[p];
      for (let k = 0; k < slice.length; k++) {
        finalItems.push(slice[k]);
      }
    }
    for (let k = 0; k < receivedPart.length; k++) {
      finalItems.push(receivedPart[k]);
    }

    return {
      index: idx,
      name: col.name,
      originalCount: col.items.length,
      parts,
      receivedFromName: prevName,
      receivedPart,
      finalItems,
    };
  });

  return {
    firstRowIsHeader: parsed.firstRowIsHeader,
    columns,
  };
}

export function formatFinalTableTsv(result: ProcessResult): string {
  const maxRows = result.columns.reduce(
    (max, col) => Math.max(max, col.finalItems.length),
    0
  );

  const lines: string[] = [];

  if (result.firstRowIsHeader) {
    lines.push(result.columns.map((col) => col.name).join('\t'));
  }

  for (let r = 0; r < maxRows; r++) {
    const rowCells = new Array<string>(COLUMN_COUNT);
    for (let c = 0; c < COLUMN_COUNT; c++) {
      rowCells[c] = result.columns[c].finalItems[r] ?? '';
    }
    lines.push(rowCells.join('\t'));
  }

  return lines.join('\n');
}
