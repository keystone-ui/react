"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";

const accounts = [
  {
    company: "Northwind Freight",
    email: "accounts.payable@northwind-freight.example.com",
    id: "acc_01",
    plan: "Scale",
  },
  {
    company: "Bluefin Studio",
    email: "hello@bluefin.example.com",
    id: "acc_02",
    plan: "Starter",
  },
  {
    company: "Halcyon Research Partners International",
    email: "procurement.team@halcyon-research-partners.example.com",
    id: "acc_03",
    plan: "Enterprise",
  },
];

export default function TableTruncate() {
  return (
    <Table layout="fixed">
      <TableHeader>
        <TableRow>
          <TableHead className="w-48">Company</TableHead>
          <TableHead>Billing email</TableHead>
          <TableHead className="w-28">Plan</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {accounts.map((account) => (
          <TableRow key={account.id}>
            <TableCell title={account.company} truncate>
              {account.company}
            </TableCell>
            <TableCell title={account.email} truncate>
              {account.email}
            </TableCell>
            <TableCell>{account.plan}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
