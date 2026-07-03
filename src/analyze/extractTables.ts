import type { TableSummary } from "../crawl/types.js";

export function normalizeTable(table: TableSummary): TableSummary {
  const lowerHeaders = table.headers.join(" ").toLowerCase();
  return {
    ...table,
    hasSearch: table.hasSearch ?? /search|filter/.test(lowerHeaders),
    hasPagination: table.hasPagination ?? false,
    hasSortControls: table.hasSortControls ?? false
  };
}
