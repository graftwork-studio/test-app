"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  ThemeToggle,
} from "@graftwork/ui";
import { FolderIcon, InboxIcon, LayoutGridIcon, MessageCircleIcon } from "lucide-react";
import { PROJECTS } from "../data";

/** `current` is a project's slug, or "queue" for the work queue. */
export function AppSidebar({ current }: { current: string }) {
  return (
    <Sidebar aria-label="Main">
      <SidebarHeader>
        <p className="px-2 py-1.5 text-md font-semibold">Graftwork app</p>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton href="/">
                <LayoutGridIcon aria-hidden />
                <span>All projects</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton href="/queue" isActive={current === "queue"}>
                <InboxIcon aria-hidden />
                <span>Work queue</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton href="/chat">
                <MessageCircleIcon aria-hidden />
                <span>Chat</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Projects</SidebarGroupLabel>
          <SidebarMenu>
            {PROJECTS.map((project) => (
              <SidebarMenuItem key={project.slug}>
                <SidebarMenuButton href={`/projects/${project.slug}`} isActive={project.slug === current}>
                  <FolderIcon aria-hidden />
                  <span>{project.name}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <ThemeToggle />
      </SidebarFooter>
    </Sidebar>
  );
}
