"use client";

import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@graftwork/ui";
import { PROJECTS } from "../projects/data";

export function ProjectsTable() {
  return (
    <div className="flex flex-col gap-3">
      <Table aria-labelledby="all-projects">
        <TableHeader>
          <TableColumn isRowHeader>Project</TableColumn>
          <TableColumn>Owner</TableColumn>
          <TableColumn>Status</TableColumn>
          <TableColumn>Updated</TableColumn>
        </TableHeader>
        <TableBody items={PROJECTS}>
          {(project) => (
            <TableRow id={project.slug}>
              <TableCell>{project.name}</TableCell>
              <TableCell>{project.owner}</TableCell>
              <TableCell>{project.status}</TableCell>
              <TableCell>{project.updated}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div>
        <Button variant="destructive" size="sm" isDisabled>
          Delete selected
        </Button>
      </div>
    </div>
  );
}
