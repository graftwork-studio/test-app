"use client";

import {
  Badge,
  type BadgeVariant,
  Button,
  DataTable,
  type DataTableColumn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
} from "@graftwork/ui";
import { CircleDashedIcon, CopyIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useMemo } from "react";
import { formatDate, type Task, TASK_STATUSES, type TaskStatus } from "../data";

const statusVariants: Record<TaskStatus, BadgeVariant> = {
  "To do": "neutral",
  "In progress": "info",
  Blocked: "warning",
  Done: "success",
};

export type TaskActions = {
  onEdit: (task: Task) => void;
  onDuplicate: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onDelete: (task: Task) => void;
};

function TaskMenu({ task, onEdit, onDuplicate, onStatusChange, onDelete }: { task: Task } & TaskActions) {
  return (
    <DropdownMenu>
      <Button variant="ghost" size="sm" aria-label={`Actions for ${task.title}`} className="w-7 px-0">
        <EllipsisIcon aria-hidden />
      </Button>
      <DropdownMenuContent aria-label={`Actions for ${task.title}`} placement="bottom end">
        <DropdownMenuItem textValue="Edit" onAction={() => onEdit(task)}>
          <PencilIcon aria-hidden />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuItem textValue="Status">
            <CircleDashedIcon aria-hidden />
            Status
          </DropdownMenuItem>
          <DropdownMenuContent
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[task.status]}
            onSelectionChange={(keys) => {
              const status = TASK_STATUSES.find((option) => keys !== "all" && keys.has(option));
              if (status && status !== task.status) onStatusChange(task, status);
            }}
          >
            {TASK_STATUSES.map((status) => (
              <DropdownMenuItem key={status} id={status}>
                {status}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenuSub>
        <DropdownMenuItem textValue="Duplicate" onAction={() => onDuplicate(task)}>
          <CopyIcon aria-hidden />
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" textValue="Delete" onAction={() => onDelete(task)}>
          <Trash2Icon aria-hidden />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export type TaskTableProps = TaskActions & {
  tasks: Task[];
  /** Hides the row menus, for an archived project. */
  isReadOnly: boolean;
};

/** Pass stable callbacks. New ones rebuild the columns, which closes any open row menu. */
export function TaskTable({ tasks, isReadOnly, onEdit, onDuplicate, onStatusChange, onDelete }: TaskTableProps) {
  const columns = useMemo<DataTableColumn<Task>[]>(() => {
    const details: DataTableColumn<Task>[] = [
      {
        accessorKey: "title",
        header: "Task",
        enableHiding: false,
        // Keeps names readable on narrow screens, where the table scrolls sideways.
        cell: ({ row }) => <span className="block min-w-48">{row.original.title}</span>,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <Badge variant={statusVariants[row.original.status]}>{row.original.status}</Badge>,
      },
      { accessorKey: "priority", header: "Priority" },
      { id: "owner", header: "Owner", accessorFn: (task) => task.owner ?? "Nobody yet" },
      {
        accessorKey: "due",
        header: "Due",
        cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.due)}</span>,
      },
    ];
    if (isReadOnly) return details;
    return [
      ...details,
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <TaskMenu
            task={row.original}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onStatusChange={onStatusChange}
            onDelete={onDelete}
          />
        ),
      },
    ];
  }, [isReadOnly, onEdit, onDuplicate, onStatusChange, onDelete]);

  return (
    <DataTable
      aria-label="Tasks"
      columns={columns}
      data={tasks}
      getRowId={(task) => task.id}
      filterColumn="title"
      filterLabel="Find a task"
      pageSize={8}
      emptyMessage="No tasks match your search."
    />
  );
}
