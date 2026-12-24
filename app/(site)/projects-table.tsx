"use client";

import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  type TableDensity,
  TableHeader,
  TableRow,
} from "@graftwork/ui";
import { useState } from "react";
import { PROJECTS } from "../projects/data";

export function ProjectsTable() {
  const [density, setDensity] = useState<TableDensity>("comfortable");
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button
          variant="secondary"
          size="sm"
          onPress={() => setDensity(density === "comfortable" ? "compact" : "comfortable")}
        >
          {density === "comfortable" ? "Show compact rows" : "Show comfortable rows"}
        </Button>
      </div>
      <Table aria-labelledby="all-projects" density={density}>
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
