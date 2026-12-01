"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";

const ROLES = [
  { label: "Admin", value: "admin" },
  { label: "Member", value: "member" },
  { label: "Viewer", value: "viewer" },
];

const PEOPLE = [
  { name: "Grace Hopper", role: "admin" },
  { name: "Alan Turing", role: "member" },
  { name: "Katherine Johnson", role: "viewer" },
];

export default function SelectGhost() {
  return (
    <Table className="max-w-md" size="lg">
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
          <TableHead className="w-40">Role</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {PEOPLE.map((person) => (
          <TableRow key={person.name}>
            <TableCell className="font-medium">{person.name}</TableCell>
            <TableCell>
              <Select defaultValue={person.role} items={ROLES}>
                <SelectTrigger
                  aria-label={`Role for ${person.name}`}
                  className="w-full"
                  size="sm"
                  variant="ghost"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
