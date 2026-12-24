import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROJECTS } from "../data";
import { ProjectScreen } from "./project-screen";

type Props = { params: Promise<{ project: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map(({ slug }) => ({ project: slug }));
}

async function findProject(params: Props["params"]) {
  const { project: slug } = await params;
  return PROJECTS.find((project) => project.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await findProject(params);
  return { title: `${project.name} · Graftwork app` };
}

/**
 * A realistic product screen. It exists so that a design-system release which
 * breaks menus, breadcrumbs, toasts, dialogs or data tables fails here, before
 * it reaches other apps.
 */
export default async function ProjectPage({ params }: Props) {
  const project = await findProject(params);
  return <ProjectScreen project={project} />;
}
