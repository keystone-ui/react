"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";

const deals = [
  {
    close: "Dec 28, 2026",
    company: "Northwind Freight",
    owner: "Ada Okonkwo",
    stage: "Qualified",
    value: "$70,800",
  },
  {
    close: "Nov 12, 2026",
    company: "Bluefin Studio",
    owner: "Chen Wei",
    stage: "Negotiation",
    value: "$18,000",
  },
  {
    close: "Nov 3, 2026",
    company: "Halcyon Research",
    owner: "Dana Fischer",
    stage: "Negotiation",
    value: "$111,360",
  },
  {
    close: "Nov 24, 2026",
    company: "Orchard Analytics",
    owner: "Bruno Silva",
    stage: "Proposal",
    value: "$960",
  },
];

export default function TableGrid() {
  return (
    <Table dividers="grid">
      <TableHeader>
        <TableRow>
          <TableHead>Company</TableHead>
          <TableHead>Stage</TableHead>
          <TableHead numeric>Value</TableHead>
          <TableHead>Expected close</TableHead>
          <TableHead>Owner</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {deals.map((deal) => (
          <TableRow key={deal.company}>
            <TableCell>{deal.company}</TableCell>
            <TableCell>{deal.stage}</TableCell>
            <TableCell numeric>{deal.value}</TableCell>
            <TableCell>{deal.close}</TableCell>
            <TableCell>{deal.owner}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
