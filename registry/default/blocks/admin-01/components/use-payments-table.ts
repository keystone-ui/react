"use client";

import { payments } from "@/components/mock-payments";
import {
  DEFAULT_KEYS,
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  EMPTY_FILTERS,
  type FilterKey,
  filterDef,
  matchesPaymentFilters,
  type PaymentFilters,
  type PaymentSortKey,
  sortPayments,
} from "@/components/payment-filters";
import { useDataTable } from "@/components/use-data-table";

/** The payment columns a person can hide. The id and actions always stay. */
export type PaymentColumnId =
  | "amount"
  | "createdAt"
  | "currency"
  | "finishedAt"
  | "playerEmail"
  | "status"
  | "type";

export function usePaymentsTable() {
  return useDataTable<
    (typeof payments)[number],
    PaymentFilters,
    FilterKey,
    PaymentSortKey,
    PaymentColumnId
  >({
    clearFor: (key) => filterDef(key).clear,
    // With every column on, the table is wider than a laptop window leaves it
    // beside the sidebar, so every row scrolled sideways. Finished is the one
    // a ledger reads least; the Columns menu brings it back, and the Sort menu
    // still sorts by it.
    defaultHiddenColumns: ["finishedAt"],
    defaultKeys: DEFAULT_KEYS,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    defaultSort: DEFAULT_SORT,
    emptyFilters: EMPTY_FILTERS,
    matches: matchesPaymentFilters,
    rows: payments,
    sortRows: sortPayments,
  });
}

export type PaymentsTableState = ReturnType<typeof usePaymentsTable>;
