import type { Project } from "@/lib/types";

/** Prefer completion, then an estimated month, then a photograph date. */
export function projectDate(project: Project) {
  if (project.completedAt) {
    return { value: project.completedAt };
  }
  if (project.estimatedAt) {
    return { value: project.estimatedAt };
  }
  if (project.photographedAt) {
    return { value: project.photographedAt };
  }
  return undefined;
}

/** Newest known date first; projects without a date come last. */
export function compareProjectDates(a: Project, b: Project): number {
  return (projectDate(b)?.value ?? "").localeCompare(projectDate(a)?.value ?? "");
}
