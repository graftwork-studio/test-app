"use client";

import {
  Button,
  DatePicker,
  Input,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Textarea,
} from "@graftwork/ui";
import { parseDate } from "@internationalized/date";
import { useState } from "react";
import { PEOPLE, PRIORITIES, type Priority, type Task } from "../data";

export type TaskDraft = Pick<Task, "title" | "priority" | "owner" | "due" | "notes">;

const NOBODY = "nobody";

const emptyDraft: TaskDraft = { title: "", priority: "Medium", owner: null, due: "2027-01-29", notes: "" };

export type TaskSheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** The task to edit. Leave it out to add a new one. */
  task?: Task;
  onSave: (draft: TaskDraft) => void;
};

export function TaskSheet({ isOpen, onOpenChange, task, onSave }: TaskSheetProps) {
  return (
    <SheetContent isOpen={isOpen} onOpenChange={onOpenChange}>
      <SheetHeader>
        <SheetTitle>{task ? "Edit task" : "New task"}</SheetTitle>
        <SheetDescription>{task ? "Change the details, then save." : "Say what needs doing and who will do it."}</SheetDescription>
      </SheetHeader>
      <TaskForm initial={task ?? emptyDraft} saveLabel={task ? "Save changes" : "Add task"} onSave={onSave} />
    </SheetContent>
  );
}

function TaskForm({ initial, saveLabel, onSave }: { initial: TaskDraft; saveLabel: string; onSave: TaskSheetProps["onSave"] }) {
  const [title, setTitle] = useState(initial.title);
  const [notes, setNotes] = useState(initial.notes);
  const [owner, setOwner] = useState(initial.owner);
  const [priority, setPriority] = useState<Priority>(initial.priority);
  const [due, setDue] = useState<string | null>(initial.due);
  const [submitted, setSubmitted] = useState(false);

  const titleError = submitted && title.trim() === "" ? "Enter a task name." : undefined;
  const dueError = submitted && due === null ? "Enter a due date." : undefined;

  return (
    <form
      noValidate
      className="flex flex-1 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (title.trim() === "" || due === null) return;
        onSave({ title: title.trim(), notes: notes.trim(), owner, priority, due });
      }}
    >
      <SheetBody className="flex flex-col gap-4">
        <Input
          label="Task name"
          isRequired
          value={title}
          onChange={setTitle}
          isInvalid={titleError !== undefined}
          errorMessage={titleError}
        />
        <Select
          label="Owner"
          selectedKey={owner ?? NOBODY}
          onSelectionChange={(key) => setOwner(key === null || key === NOBODY ? null : String(key))}
        >
          {[
            <SelectItem key={NOBODY} id={NOBODY}>
              Nobody yet
            </SelectItem>,
            ...PEOPLE.map((person) => (
              <SelectItem key={person} id={person}>
                {person}
              </SelectItem>
            )),
          ]}
        </Select>
        <RadioGroup
          label="Priority"
          orientation="horizontal"
          value={priority}
          onChange={(value) => setPriority(PRIORITIES.find((option) => option === value) ?? "Medium")}
        >
          {PRIORITIES.map((option) => (
            <Radio key={option} value={option}>
              {option}
            </Radio>
          ))}
        </RadioGroup>
        <DatePicker
          label="Due date"
          isRequired
          value={due === null ? null : parseDate(due)}
          onChange={(value) => setDue(value === null ? null : value.toString())}
          isInvalid={dueError !== undefined}
          errorMessage={dueError}
        />
        <Textarea label="Notes" value={notes} onChange={setNotes} />
      </SheetBody>
      <SheetFooter>
        <Button slot="close" variant="secondary">
          Cancel
        </Button>
        <Button type="submit">{saveLabel}</Button>
      </SheetFooter>
    </form>
  );
}
