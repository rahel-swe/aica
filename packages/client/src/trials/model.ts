import cases from './cases.json';

export const roles = ['design', 'analysis', 'planning'] as const;
export type Role = (typeof roles)[number];
export const reactions = ['more', 'maybe', 'pass'] as const;
export type Reaction = (typeof reactions)[number];
export type Notebook = Partial<Record<Role, Reaction>>;

export function readNotebook(raw: string | null): Notebook {
  const result: Notebook = {};
  try {
    const data = JSON.parse(raw ?? '{}');
    for (const role of roles) {
      if (reactions.includes(data?.[role])) result[role] = data[role];
    }
  } catch {
    // A damaged local entry should never block access to the trials.
  }
  return result;
}

export function rate(course: (typeof cases.analysis.courses)[number]) {
  return course.finished / course.started;
}

export function served(block: number, stops: number[]) {
  return stops.some((stop) => Math.abs(block - stop) <= 1);
}

export function coverage(stops: number[]) {
  return cases.planning.households.reduce(
    (sum, count, block) => sum + (served(block, stops) ? count : 0),
    0
  );
}

export function toggleStop(stops: number[], block: number) {
  if (stops.includes(block)) return stops.filter((stop) => stop !== block);
  return stops.length < 2 ? [...stops, block] : stops;
}
