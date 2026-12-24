/** Sample projects, people and tasks. There's no database: changes last until the page reloads. */

export const PEOPLE = ["Priya Shah", "Tom Okafor", "Lena Fischer", "Sam Rivera"] as const;

export const TASK_STATUSES = ["To do", "In progress", "Blocked", "Done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const PRIORITIES = ["Low", "Medium", "High"] as const;
export type Priority = (typeof PRIORITIES)[number];

export type Task = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  /** Null when nobody owns the task yet. */
  owner: string | null;
  /** An ISO date, such as 2027-01-15. */
  due: string;
  notes: string;
};

export type ProjectStatus = "Live" | "Draft" | "Archived";

export type Project = {
  slug: string;
  name: string;
  description: string;
  owner: string;
  status: ProjectStatus;
  updated: string;
  tasks: Task[];
};

function tasks(prefix: string, rows: [string, TaskStatus, Priority, string | null, string, string?][]): Task[] {
  return rows.map(([title, status, priority, owner, due, notes = ""], index) => ({
    id: `${prefix}-${index + 1}`,
    title,
    status,
    priority,
    owner,
    due,
    notes,
  }));
}

export const PROJECTS: Project[] = [
  {
    slug: "atlas",
    name: "Atlas",
    description: "A new checkout for customers in Europe.",
    owner: "Priya Shah",
    status: "Live",
    updated: "18 Nov 2026",
    tasks: tasks("ATL", [
      ["Add Apple Pay and Google Pay", "In progress", "High", "Tom Okafor", "2027-01-08"],
      ["Agree refund rules with finance", "Blocked", "High", "Priya Shah", "2027-01-11", "Waiting for the finance team's January policy."],
      ["Translate receipts into French and German", "To do", "Medium", "Lena Fischer", "2027-01-15"],
      ["Show delivery dates before payment", "Done", "High", "Sam Rivera", "2026-12-04"],
      ["Test checkout with a screen reader", "In progress", "High", "Lena Fischer", "2027-01-12"],
      ["Remember a customer's last address", "To do", "Low", null, "2027-02-02"],
      ["Explain declined cards clearly", "Done", "Medium", "Priya Shah", "2026-12-11"],
      ["Move tax rates out of the code", "To do", "Medium", "Tom Okafor", "2027-01-22"],
      ["Set up alerts for failed payments", "Done", "High", "Tom Okafor", "2026-12-16"],
      ["Write the launch announcement", "To do", "Low", "Sam Rivera", "2027-02-09"],
    ]),
  },
  {
    slug: "beacon",
    name: "Beacon",
    description: "Status updates that customers can subscribe to.",
    owner: "Tom Okafor",
    status: "Draft",
    updated: "12 Nov 2026",
    tasks: tasks("BEA", [
      ["Interview five support agents", "In progress", "High", "Tom Okafor", "2027-01-14"],
      ["Sketch the subscription settings", "To do", "Medium", "Lena Fischer", "2027-01-20"],
      ["Compare email providers", "To do", "Low", null, "2027-01-28"],
    ]),
  },
  {
    slug: "cobalt",
    name: "Cobalt",
    description: "Faster reports for large accounts.",
    owner: "Lena Fischer",
    status: "Live",
    updated: "3 Nov 2026",
    tasks: [],
  },
  {
    slug: "delta",
    name: "Delta",
    description: "The old partner portal.",
    owner: "Sam Rivera",
    status: "Archived",
    updated: "28 Oct 2026",
    tasks: tasks("DEL", [
      ["Redirect partners to the new portal", "Done", "High", "Sam Rivera", "2026-10-20"],
      ["Export partner contracts", "Done", "Medium", "Priya Shah", "2026-10-26"],
    ]),
  },
];

/** "8 Jan 2027". Fixed to UTC, so the server and the browser always agree. */
export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}
