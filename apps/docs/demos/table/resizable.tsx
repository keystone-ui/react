"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableColumnResizer,
  TableHead,
  TableHeader,
  TableRow,
  useTableColumnWidths,
} from "@keystoneui/react/table";

const columns = [
  { id: "company", label: "Company" },
  { id: "contact", label: "Contact" },
  { id: "stage", label: "Stage" },
  { id: "value", label: "Value" },
] as const;

const leads = [
  {
    company: "Northwind Freight",
    contact: "Maya Lindqvist · Founder & CEO",
    stage: "Qualified",
    value: "$70,800 / yr",
  },
  {
    company: "Bluefin Studio",
    contact: "Jonah Whitaker · Revenue Operations Lead",
    stage: "Negotiation",
    value: "$18,000 / yr",
  },
  {
    company: "Halcyon Research",
    contact: "Ingrid Solberg · Head of Operations",
    stage: "Proposal",
    value: "$111,360 / yr",
  },
];

export default function TableResizable() {
  const { reset, setWidth, total, widths } = useTableColumnWidths(
    { company: 200, contact: 280, stage: 140, value: 140 },
    { minWidth: 96 }
  );

  return (
    // Fixed layout honours the widths; the total keeps a wider column from
    // squeezing its neighbours, so the table scrolls instead.
    <Table
      dividers="grid"
      layout="fixed"
      style={{ minWidth: "100%", width: total }}
    >
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead
              key={column.id}
              style={{ width: widths[column.id] }}
              // A column dragged narrower than its label cuts the label.
              title={column.label}
            >
              {column.label}
              <TableColumnResizer
                aria-label={`Resize ${column.label} column`}
                minWidth={96}
                onReset={() => reset(column.id)}
                onWidthChange={(width) => setWidth(column.id, width)}
                width={widths[column.id]}
              />
            </TableHead>
          ))}
          {/* Takes the slack when the columns are narrower than the
              container, so the lines reach its edge. */}
          <TableHead aria-hidden />
        </TableRow>
      </TableHeader>
      <TableBody>
        {leads.map((lead) => (
          <TableRow key={lead.company}>
            {columns.map((column) => (
              <TableCell key={column.id} title={lead[column.id]} truncate>
                {lead[column.id]}
              </TableCell>
            ))}
            <TableCell aria-hidden />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
