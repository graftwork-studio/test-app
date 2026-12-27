import { PEOPLE } from "../projects/data";

/** 500 made-up customer reviews, the same every time. Changes last until the page reloads. */

export type Risk = "High" | "Medium" | "Low";
export type Deadline = "Overdue" | "Due today" | "Later";

export type Review = {
  id: string;
  customer: string;
  risk: Risk;
  status: string;
  deadline: Deadline;
  /** An ISO date, such as 2027-01-15. */
  due: string;
  owner: string;
  type: string;
  country: string;
  screening: string;
  documents: string;
  address: string;
  opened: string;
  lastReview: string;
  sourceOfFunds: string;
  team: string;
  channel: string;
  product: string;
  updated: string;
  notes: string;
};

export const NOBODY = "Nobody yet";

const FIRST_NAMES = ["Priya", "Tom", "Lena", "Sam", "Amira", "Jonas", "Mei", "Oscar", "Nadia", "Callum", "Ines", "Ravi"];
const LAST_NAMES = ["Shah", "Okafor", "Fischer", "Rivera", "Haddad", "Lindqvist", "Tan", "Byrne", "Kovac", "Fraser", "Moreau"];
const RISKS: Risk[] = ["Low", "Medium", "Low", "High", "Low", "Medium"];

const pick = <T,>(list: readonly T[], index: number) => list[index % list.length] as T;

/** The date a number of days after 24 December 2026, the day this queue is set on. */
const day = (offset: number) => new Date(Date.UTC(2026, 11, 24 + offset)).toISOString().slice(0, 10);

export const REVIEWS: Review[] = Array.from({ length: 500 }, (_, index) => {
  const deadline: Deadline = index < 60 ? "Overdue" : index < 150 ? "Due today" : "Later";
  const due = { Overdue: -1 - (index % 9), "Due today": 0, Later: 1 + (index % 40) }[deadline];
  return {
    id: `REV-${48210 + index}`,
    customer: `${pick(FIRST_NAMES, index)} ${pick(LAST_NAMES, index * 7 + Math.floor(index / 12))}`,
    risk: pick(RISKS, index * 5 + Math.floor(index / 6)),
    status: pick(["Not started", "In review", "Waiting for customer", "Escalated", "In review"], index * 3 + Math.floor(index / 5)),
    deadline,
    due: day(due),
    owner: pick([...PEOPLE, NOBODY], index * 3 + Math.floor(index / 7)),
    type: pick(["Periodic review", "New customer", "Trigger event"], index),
    country: pick(["United Kingdom", "Ireland", "Germany", "France", "Spain"], index * 2 + Math.floor(index / 9)),
    screening: pick(["No matches", "No matches", "1 to check", "No matches", "3 to check"], index),
    documents: pick(["Complete", "Passport expired", "Complete", "Missing"], index),
    address: pick(["Changed", "Confirmed", "Confirmed"], index),
    opened: day(due - 30),
    lastReview: day(due - 1100),
    sourceOfFunds: pick(["Salary", "Business income", "Pension"], index),
    team: pick(["London", "Leeds", "Dublin"], index),
    channel: pick(["Online", "Branch", "Broker"], index),
    product: pick(["Current account", "Business account", "Mortgage"], index),
    updated: day(Math.min(due, 0) - 2),
    notes: pick(["Called, no answer", "None", "Asked for proof of address"], index),
  };
});
