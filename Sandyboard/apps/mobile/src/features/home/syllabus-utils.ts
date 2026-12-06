import type { ParentSyllabusProgress } from './home-types';

export type SyllabusUnitForSummary = {
  id: string;
  unit_code: string | null;
  title: string;
  status: 'planned' | 'in_progress' | 'completed';
  completed_on?: string | null;
};

export function summarizeSyllabusUnits(
  id: string,
  subjectName: string,
  units: SyllabusUnitForSummary[],
): ParentSyllabusProgress | null {
  if (units.length === 0) return null;

  const completedUnits = units.filter((unit) => unit.status === 'completed').length;
  const inProgressUnit = units.find((unit) => unit.status === 'in_progress');
  const currentUnit = inProgressUnit
    ? [inProgressUnit.unit_code, inProgressUnit.title].filter(Boolean).join(' · ')
    : null;

  return {
    id,
    subjectName,
    completedUnits,
    totalUnits: units.length,
    percentComplete: Math.round((completedUnits / units.length) * 100),
    currentUnit,
    completedUnitDates: units
      .flatMap((unit) => unit.status === 'completed' && unit.completed_on ? [unit.completed_on] : [])
      .sort((left, right) => left.localeCompare(right)),
  };
}
