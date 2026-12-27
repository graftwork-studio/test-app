"use client";

import {
  AppShell,
  AppShellContent,
  AppShellHeader,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  DirectionProvider,
  toast,
} from "@graftwork/ui";
import { useState } from "react";
import { PEOPLE } from "../projects/data";
import { AppSidebar } from "../projects/[project]/app-sidebar";
import { REVIEWS } from "./data";
import { ReviewTable } from "./review-table";

const ME = PEOPLE[0];

export function QueueScreen() {
  const [reviews, setReviews] = useState(REVIEWS);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const assignToMe = () => {
    const chosen = new Set(selectedIds);
    setReviews((all) => all.map((review) => (chosen.has(review.id) ? { ...review, owner: ME } : review)));
    toast({ title: chosen.size === 1 ? "1 review assigned to you" : `${chosen.size} reviews assigned to you`, variant: "success" });
  };

  return (
    <DirectionProvider locale="en-GB">
      <AppShell sidebar={<AppSidebar current="queue" />} skipLinkLabel={null}>
        <AppShellHeader
          actions={
            <Button isDisabled={selectedIds.length === 0} onPress={assignToMe}>
              Assign to me
            </Button>
          }
        >
          <Breadcrumb>
            <BreadcrumbItem className="hidden sm:flex" href="/">
              Graftwork
            </BreadcrumbItem>
            <BreadcrumbItem>Work queue</BreadcrumbItem>
          </Breadcrumb>
        </AppShellHeader>

        <AppShellContent id="main" className="w-full gap-6 py-6 md:px-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl leading-heading font-semibold">Work queue</h1>
            <p className="text-text-secondary">Customer reviews, with the most urgent first.</p>
          </div>
          <ReviewTable reviews={reviews} onSelectionChange={setSelectedIds} />
        </AppShellContent>
      </AppShell>
    </DirectionProvider>
  );
}
