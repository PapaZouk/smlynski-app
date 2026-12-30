import type { Project } from "@/lib/types";

/** Prefer completion, then an estimated month, then a photograph date. */
export function projectDate(project: Project) {
  if (project.completedAt) {
    return { value: project.completedAt, label: undefined, kind: "completed" };
  }
  if (project.estimatedAt) {
    return {
      value: project.estimatedAt,
      label: "Data orientacyjna",
      kind: "estimated",
    };
  }
  if (project.photographedAt) {
    return { value: project.photographedAt, label: "Zdjęcia", kind: "photo" };
  }
  return undefined;
}

/** Newest known date first; projects without a date come last. */
export function compareProjectDates(a: Project, b: Project): number {
  return (projectDate(b)?.value ?? "").localeCompare(projectDate(a)?.value ?? "");
}
