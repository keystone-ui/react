"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";
import { ToggleGroup, ToggleGroupItem } from "@keystoneui/react/toggle-group";
import { useState } from "react";

const invoices = [
  { amount: "$250.00", customer: "Ada Okonkwo", id: "INV-001" },
  { amount: "$150.00", customer: "Bruno Silva", id: "INV-002" },
  { amount: "$350.00", customer: "Chen Wei", id: "INV-003" },
];

type RowHeight = "sm" | "default" | "lg";

export default function TableSectionSizes() {
  const [rowHeight, setRowHeight] = useState<RowHeight>("sm");

  return (
    <div className="flex w-full flex-col gap-3">
      <ToggleGroup
        aria-label="Row height"
        onValueChange={(next) => {
          if (next[0]) {
            setRowHeight(next[0] as RowHeight);
          }
        }}
        size="sm"
        value={[rowHeight]}
        variant="outline"
      >
        <ToggleGroupItem value="sm">Compact</ToggleGroupItem>
        <ToggleGroupItem value="default">Default</ToggleGroupItem>
        <ToggleGroupItem value="lg">Comfortable</ToggleGroupItem>
      </ToggleGroup>
      <Table size={rowHeight}>
        <TableHeader size="default">
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell>{invoice.id}</TableCell>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell numeric>{invoice.amount}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter size="default">
          <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell numeric>$750.00</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
