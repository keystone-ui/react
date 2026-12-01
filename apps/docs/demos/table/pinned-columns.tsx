"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";
import type { CSSProperties } from "react";

const leads = [
  {
    company: "Northwind Freight",
    owner: "Ada Okonkwo",
    plan: "Scale",
    source: "Referral",
    stage: "Proposal",
    value: "$89,280",
  },
  {
    company: "Copperleaf Dental",
    owner: "Dana Fischer",
    plan: "Growth",
    source: "Website",
    stage: "Qualified",
    value: "$12,480",
  },
  {
    company: "Ironbark Construction",
    owner: "Chen Wei",
    plan: "Starter",
    source: "Event",
    stage: "New",
    value: "$4,320",
  },
];

/** The plan column starts where the 160px company column ends. */
const AFTER_COMPANY = { "--ks-pin-offset": "160px" } as CSSProperties;

export default function TablePinnedColumns() {
  return (
    <Table hoverable style={{ minWidth: 820 }}>
      <TableHeader>
        <TableRow>
          <TableHead className="w-40 min-w-40" pinned>
            Company
          </TableHead>
          <TableHead className="w-24 min-w-24" pinned style={AFTER_COMPANY}>
            Plan
          </TableHead>
          <TableHead>Stage</TableHead>
          <TableHead>Owner</TableHead>
          <TableHead>Source</TableHead>
          <TableHead numeric>Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {leads.map((lead) => (
          <TableRow key={lead.company}>
            <TableCell pinned>{lead.company}</TableCell>
            <TableCell pinned style={AFTER_COMPANY}>
              {lead.plan}
            </TableCell>
            <TableCell>{lead.stage}</TableCell>
            <TableCell>{lead.owner}</TableCell>
            <TableCell>{lead.source}</TableCell>
            <TableCell numeric>{lead.value}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
