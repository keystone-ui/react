"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";

const notes = [
  {
    date: "Nov 28",
    id: "n1",
    note: "Renewal call booked for next week.",
    owner: "Ada Okonkwo",
  },
  {
    date: "Nov 26",
    id: "n2",
    note: "Asked for a revised quote with annual billing and a separate seat count for the contractors who join in the spring.",
    owner: "Chen Wei",
  },
  {
    date: "Nov 21",
    id: "n3",
    note: "Security review passed. Legal is checking the data processing terms before signature.",
    owner: "Dana Fischer",
  },
];

export default function TableWrap() {
  return (
    <Table className="max-w-xl">
      <TableHeader>
        <TableRow>
          <TableHead className="w-24">Date</TableHead>
          <TableHead className="w-36">Owner</TableHead>
          <TableHead>Note</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {notes.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{row.date}</TableCell>
            <TableCell>{row.owner}</TableCell>
            <TableCell wrap>{row.note}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
