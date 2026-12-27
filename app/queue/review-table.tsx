"use client";

import { Badge, type BadgeVariant, DataTable, type DataTableColumn } from "@graftwork/ui";
import Link from "next/link";
import { formatDate } from "../projects/data";
import type { Review, Risk } from "./data";

const riskVariants: Record<Risk, BadgeVariant> = { High: "error", Medium: "warning", Low: "success" };

/** A column of dates. They sort in date order, because the values are ISO dates. */
const dateColumn = (accessorKey: "due" | "opened" | "lastReview" | "updated", header: string): DataTableColumn<Review> => ({
  accessorKey,
  header,
  width: "9rem",
  cell: ({ row }) => formatDate(row.original[accessorKey]),
});

// Ten columns show to begin with. The rest are in the Columns menu.
const columns: DataTableColumn<Review>[] = [
  {
    accessorKey: "customer",
    header: "Customer",
    width: "11rem",
    isPinned: true,
    enableHiding: false,
    cell: ({ row }) => <Link href={`/queue/${row.original.id}`}>{row.original.customer}</Link>,
  },
  {
    accessorKey: "risk",
    header: "Risk",
    width: "7rem",
    filter: ["High", "Medium", "Low"],
    cell: ({ row }) => <Badge variant={riskVariants[row.original.risk]}>{row.original.risk}</Badge>,
  },
  { accessorKey: "status", header: "Status", width: "12rem", filter: true },
  dateColumn("due", "Due"),
  { accessorKey: "owner", header: "Owner", width: "9rem", filter: true },
  { accessorKey: "type", header: "Review type", width: "10rem", filter: true },
  { accessorKey: "country", header: "Country", width: "10rem" },
  { accessorKey: "screening", header: "Screening", width: "9rem" },
  { accessorKey: "documents", header: "Documents", width: "11rem" },
  { accessorKey: "address", header: "Address", width: "8rem" },
  { ...dateColumn("opened", "Opened"), isHiddenByDefault: true },
  { ...dateColumn("lastReview", "Last review"), isHiddenByDefault: true },
  { accessorKey: "sourceOfFunds", header: "Source of funds", width: "11rem", isHiddenByDefault: true },
  { accessorKey: "team", header: "Team", width: "8rem", isHiddenByDefault: true },
  { accessorKey: "channel", header: "Channel", width: "8rem", isHiddenByDefault: true },
  { accessorKey: "product", header: "Product", width: "10rem", isHiddenByDefault: true },
  { accessorKey: "id", header: "Reference", width: "9rem", isHiddenByDefault: true },
  { accessorKey: "deadline", header: "Deadline", width: "9rem", isHiddenByDefault: true },
  { ...dateColumn("updated", "Updated"), isHiddenByDefault: true },
  { accessorKey: "notes", header: "Notes", width: "15rem", isHiddenByDefault: true },
];

export type ReviewTableProps = {
  reviews: Review[];
  onSelectionChange: (ids: string[]) => void;
};

export function ReviewTable({ reviews, onSelectionChange }: ReviewTableProps) {
  return (
    <DataTable
      aria-label="Reviews"
      columns={columns}
      data={reviews}
      getRowId={(review) => review.id}
      filterColumn="customer"
      filterLabel="Find a customer"
      selectionMode="multiple"
      onSelectionChange={onSelectionChange}
      pageSize={25}
      groupBy={(review) => review.deadline}
      isGroupCollapsible
      isResizable
      emptyMessage="No reviews match."
    />
  );
}
