/** A single source of truth for parent-facing syllabus percentages and progress bars. */
export function getSyllabusPercent(completedUnits: number, totalUnits: number): number | null {
  if (!Number.isInteger(completedUnits) || !Number.isInteger(totalUnits) || totalUnits <= 0) return null;
  if (completedUnits < 0 || completedUnits > totalUnits) return null;
  return Math.round((completedUnits / totalUnits) * 100);
}

export function summarizeSyllabusProgress<T extends { completedUnits: number; totalUnits: number }>(subjects: T[]) {
  const completedUnits = subjects.reduce((sum, subject) => sum + subject.completedUnits, 0);
  const totalUnits = subjects.reduce((sum, subject) => sum + subject.totalUnits, 0);
  return {
    completedUnits,
    totalUnits,
    percent: getSyllabusPercent(completedUnits, totalUnits),
  };
}
