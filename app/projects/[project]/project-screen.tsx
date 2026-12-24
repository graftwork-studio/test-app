"use client";

import {
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AppShell,
  AppShellContent,
  AppShellHeader,
  Avatar,
  AvatarGroup,
  Badge,
  type BadgeVariant,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  DirectionProvider,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  Empty,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
  Progress,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  toast,
  toastQueue,
} from "@graftwork/ui";
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  CircleDashedIcon,
  EllipsisIcon,
  LayersIcon,
  LinkIcon,
  ListTodoIcon,
  PlusIcon,
} from "lucide-react";
import { useCallback, useState } from "react";
import { type Project, type ProjectStatus, PROJECTS, type Task, type TaskStatus } from "../data";
import { AppSidebar } from "./app-sidebar";
import { type TaskDraft, TaskSheet } from "./task-sheet";
import { TaskTable } from "./task-table";

const projectVariants: Record<ProjectStatus, BadgeVariant> = { Live: "success", Draft: "neutral", Archived: "outline" };

type Activity = { id: number; text: string; when: string };

/** A toast with an Undo button. Undo also closes the toast. */
function toastWithUndo(title: string, onUndo: () => void) {
  const key = toast({
    title,
    variant: "success",
    action: (
      <Button
        size="sm"
        variant="secondary"
        onPress={() => {
          onUndo();
          toastQueue.close(key);
        }}
      >
        Undo
      </Button>
    ),
  });
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link copied", variant: "info" });
  } catch {
    toast({ title: "Couldn't copy the link", description: "Copy it from the address bar instead.", variant: "error" });
  }
}

/** The number at the end of an id: 12 for "ATL-12". */
const taskNumber = (task: Task) => Number(task.id.split("-")[1]);

function withNewTask(tasks: Task[], prefix: string, task: Omit<Task, "id">): Task[] {
  return [{ ...task, id: `${prefix}-${Math.max(0, ...tasks.map(taskNumber)) + 1}` }, ...tasks];
}

export function ProjectScreen({ project }: { project: Project }) {
  const [status, setStatus] = useState(project.status);
  const [allTasks, setTasks] = useState(project.tasks);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [activity, setActivity] = useState<Activity[]>([
    { id: 0, text: `${project.owner} updated the project`, when: project.updated },
  ]);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Task>();

  // Deleted tasks keep their place in the list, so Undo puts them back where they were.
  const tasks = allTasks.filter((task) => !deletedIds.includes(task.id));
  const isArchived = status === "Archived";
  const done = tasks.filter((task) => task.status === "Done").length;
  const people = [...new Set([project.owner, ...tasks.flatMap((task) => task.owner ?? [])])];
  const prefix = project.slug.slice(0, 3).toUpperCase();

  const log = useCallback((text: string) => {
    setActivity((entries) => [{ id: entries.length, text, when: "Just now" }, ...entries]);
  }, []);

  const changeTaskStatus = useCallback(
    (task: Task, next: TaskStatus) => {
      const move = (to: TaskStatus) => {
        setTasks((all) => all.map((other) => (other.id === task.id ? { ...other, status: to } : other)));
        log(`You moved “${task.title}” to ${to}`);
      };
      move(next);
      toastWithUndo(`Moved to ${next}`, () => move(task.status));
    },
    [log],
  );

  const deleteTask = useCallback(
    (task: Task) => {
      setDeletedIds((ids) => [...ids, task.id]);
      log(`You deleted “${task.title}”`);
      toastWithUndo("Task deleted", () => {
        setDeletedIds((ids) => ids.filter((id) => id !== task.id));
        log(`You restored “${task.title}”`);
      });
    },
    [log],
  );

  const duplicateTask = useCallback(
    (task: Task) => {
      setTasks((all) => withNewTask(all, prefix, { ...task, title: `${task.title} (copy)` }));
      log(`You duplicated “${task.title}”`);
      toast({ title: "Task duplicated", variant: "success" });
    },
    [log, prefix],
  );

  const editTask = useCallback((task: Task) => {
    setEditing(task);
    setIsSheetOpen(true);
  }, []);

  const addTask = () => {
    setEditing(undefined);
    setIsSheetOpen(true);
  };

  const saveTask = (draft: TaskDraft) => {
    setIsSheetOpen(false);
    if (editing) {
      setTasks((all) => all.map((task) => (task.id === editing.id ? { ...task, ...draft } : task)));
      log(`You edited “${draft.title}”`);
      toast({ title: "Changes saved", variant: "success" });
      return;
    }
    setTasks((all) => withNewTask(all, prefix, { ...draft, status: "To do" }));
    log(`You added “${draft.title}”`);
    if (draft.owner) toast({ title: "Task added", variant: "success" });
    else toast({ title: "Task added without an owner", description: "Edit it to choose who will do it.", variant: "warning" });
  };

  const changeStatus = (next: ProjectStatus) => {
    const previous = status;
    const move = (to: ProjectStatus) => {
      setStatus(to);
      log(`You changed the project to ${to}`);
    };
    move(next);
    toastWithUndo(next === "Archived" ? `${project.name} archived` : `${project.name} is now ${next}`, () => move(previous));
  };

  return (
    // The app is in British English, so dates are typed day first whatever the browser's language.
    <DirectionProvider locale="en-GB">
      {/* The root layout has the app's skip link, so AppShell doesn't add another. */}
      <AppShell sidebar={<AppSidebar current={project.slug} />} skipLinkLabel={null}>
        <AppShellHeader
          actions={
            <>
              {isArchived ? null : (
                <Button onPress={addTask}>
                  <PlusIcon aria-hidden />
                  New task
                </Button>
              )}
              <DropdownMenu>
                <Button variant="ghost" aria-label="Project actions" className="w-8 px-0">
                  <EllipsisIcon aria-hidden />
                </Button>
                <DropdownMenuContent aria-label="Project actions" placement="bottom end">
                  <DropdownMenuItem textValue="Copy link" onAction={copyLink}>
                    <LinkIcon aria-hidden />
                    Copy link
                  </DropdownMenuItem>
                  <DropdownMenuSub>
                    <DropdownMenuItem textValue="Status" isDisabled={isArchived}>
                      <CircleDashedIcon aria-hidden />
                      Status
                    </DropdownMenuItem>
                    <DropdownMenuContent
                      selectionMode="single"
                      disallowEmptySelection
                      selectedKeys={[status]}
                      onSelectionChange={(keys) => {
                        const next = (["Live", "Draft"] as const).find((option) => keys !== "all" && keys.has(option));
                        if (next && next !== status) changeStatus(next);
                      }}
                    >
                      <DropdownMenuItem id="Live">Live</DropdownMenuItem>
                      <DropdownMenuItem id="Draft">Draft</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  {isArchived ? (
                    <DropdownMenuItem textValue="Restore project" onAction={() => changeStatus("Draft")}>
                      <ArchiveRestoreIcon aria-hidden />
                      Restore project
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem variant="destructive" textValue="Archive project" onAction={() => setIsArchiving(true)}>
                      <ArchiveIcon aria-hidden />
                      Archive project
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          }
        >
          <Breadcrumb>
            <BreadcrumbItem
              className="hidden md:flex"
              icon={<LayersIcon />}
              menu={
                <DropdownMenuContent aria-label="Places in Graftwork">
                  <DropdownMenuItem href="/">All projects</DropdownMenuItem>
                  <DropdownMenuItem href="/chat">Chat</DropdownMenuItem>
                </DropdownMenuContent>
              }
            >
              Graftwork
            </BreadcrumbItem>
            <BreadcrumbItem
              className="hidden sm:flex"
              href="/"
              menu={
                <DropdownMenuContent aria-label="Other projects">
                  {PROJECTS.filter((other) => other.slug !== project.slug).map((other) => (
                    <DropdownMenuItem key={other.slug} href={`/projects/${other.slug}`}>
                      {other.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              }
            >
              Projects
            </BreadcrumbItem>
            <BreadcrumbItem>{project.name}</BreadcrumbItem>
          </Breadcrumb>
        </AppShellHeader>

        <AppShellContent id="main" className="mx-auto w-full max-w-6xl gap-6 py-6 md:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl leading-heading font-semibold">{project.name}</h1>
                <Badge variant={projectVariants[status]}>{status}</Badge>
              </div>
              <p className="text-text-secondary">{project.description}</p>
            </div>
            <AvatarGroup role="group" aria-label="People on this project" max={4}>
              {people.map((person) => (
                <Avatar key={person} name={person} />
              ))}
            </AvatarGroup>
          </div>

          {tasks.length > 0 ? (
            <Progress label={`${done} of ${tasks.length} tasks done`} value={done} maxValue={tasks.length} className="max-w-sm" />
          ) : null}

          <Tabs>
            <TabList aria-label="Project">
              <Tab id="tasks">Tasks</Tab>
              <Tab id="activity">Activity</Tab>
            </TabList>
            <TabPanel id="tasks">
              {tasks.length > 0 ? (
                <TaskTable
                  tasks={tasks}
                  isReadOnly={isArchived}
                  onEdit={editTask}
                  onDuplicate={duplicateTask}
                  onStatusChange={changeTaskStatus}
                  onDelete={deleteTask}
                />
              ) : (
                <Empty
                  icon={<ListTodoIcon />}
                  title="No tasks yet"
                  description={isArchived ? "Restore the project to add some." : "Add the first thing that needs doing."}
                  action={isArchived ? undefined : <Button onPress={addTask}>Add a task</Button>}
                />
              )}
            </TabPanel>
            <TabPanel id="activity">
              <ItemGroup>
                {activity.map((entry) => (
                  <Item key={entry.id} variant="outline" size="sm">
                    <ItemContent>
                      <ItemTitle>{entry.text}</ItemTitle>
                      <ItemDescription>{entry.when}</ItemDescription>
                    </ItemContent>
                  </Item>
                ))}
              </ItemGroup>
            </TabPanel>
          </Tabs>
        </AppShellContent>

        <TaskSheet isOpen={isSheetOpen} onOpenChange={setIsSheetOpen} task={editing} onSave={saveTask} />

        <AlertDialogContent isOpen={isArchiving} onOpenChange={setIsArchiving}>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {project.name}?</AlertDialogTitle>
            <AlertDialogDescription>Nobody can add or change tasks until you restore it.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button slot="close" variant="secondary">
              Cancel
            </Button>
            <Button
              variant="destructive"
              onPress={() => {
                setIsArchiving(false);
                changeStatus("Archived");
              }}
            >
              Archive project
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AppShell>
    </DirectionProvider>
  );
}
