import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import type { ReportAssessment } from './report-types';

const assessmentSchema = z.object({
  assessment_id: z.string(),
  subject_name: z.string(),
  title: z.string(),
  kind: z.enum(['test', 'exam']),
  assessment_date: z.string(),
  score: z.coerce.number(),
  maximum_score: z.coerce.number(),
  score_percent: z.coerce.number(),
  class_average_percent: z.coerce.number(),
  scored_learners: z.coerce.number(),
  subject_average_percent: z.coerce.number(),
  subject_class_average_percent: z.coerce.number(),
  subject_assessment_count: z.coerce.number(),
  previous_score: z.coerce.number().nullable(),
  previous_maximum_score: z.coerce.number().nullable(),
  previous_score_percent: z.coerce.number().nullable(),
  previous_assessment_date: z.string().nullable(),
  previous_class_average_percent: z.coerce.number().nullable(),
  change_percentage_points: z.coerce.number().nullable(),
  overall_average_percent: z.coerce.number(),
  overall_class_average_percent: z.coerce.number(),
  total_assessments: z.coerce.number(),
});
const assessmentUnitSchema = z.object({
  assessment_id: z.string(),
  unit_code: z.string().nullable(),
  unit_title: z.string().nullable(),
});
const assessmentTermSchema = z.object({
  assessment_id: z.string(),
  term_number: z.coerce.number().int().min(1).max(4).nullable(),
});

export async function getParentAssessmentReport(learnerId: string): Promise<ReportAssessment[]> {
  if (!supabase) throw new Error('Sandyboard is not connected to its data service.');
  const [reportResult, unitResult, termResult] = await Promise.all([
    supabase.rpc('get_parent_assessment_report', { _learner_id: learnerId }),
    supabase.rpc('get_parent_assessment_units', { _learner_id: learnerId }),
    supabase.rpc('get_parent_assessment_terms', { _learner_id: learnerId }),
  ]);
  if (reportResult.error) throw reportResult.error;
  if (unitResult.error) throw unitResult.error;
  if (termResult.error) throw termResult.error;
  const parsed = z.array(assessmentSchema).parse(reportResult.data ?? []);
  const unitLabels = new Map(z.array(assessmentUnitSchema).parse(unitResult.data ?? []).map((row) => [
    row.assessment_id,
    { code: row.unit_code, title: row.unit_title },
  ]));
  const terms = new Map(z.array(assessmentTermSchema).parse(termResult.data ?? []).map((row) => [row.assessment_id, row.term_number as 1 | 2 | 3 | 4 | null]));
  return parsed.map((row) => {
    const unit = unitLabels.get(row.assessment_id);
    const unitGroupKey = unit && (unit.title || unit.code) ? `${unit.code ?? ''}:${unit.title ?? ''}` : null;
    return {
      id: row.assessment_id,
      subject: row.subject_name,
      unitGroupKey,
      unitCode: unit?.code ?? null,
      unitTitle: unit?.title ?? null,
      termNumber: terms.get(row.assessment_id) ?? null,
      title: row.title,
      kind: row.kind,
      date: row.assessment_date,
      score: row.score,
      maximumScore: row.maximum_score,
      scorePercent: row.score_percent,
      classAveragePercent: row.class_average_percent,
      scoredLearners: row.scored_learners,
      subjectAveragePercent: row.subject_average_percent,
      subjectClassAveragePercent: row.subject_class_average_percent,
      subjectAssessmentCount: row.subject_assessment_count,
      previousScore: row.previous_score,
      previousMaximumScore: row.previous_maximum_score,
      previousScorePercent: row.previous_score_percent,
      previousDate: row.previous_assessment_date,
      previousClassAveragePercent: row.previous_class_average_percent,
      changePercentagePoints: row.change_percentage_points,
      overallAveragePercent: row.overall_average_percent,
      overallClassAveragePercent: row.overall_class_average_percent,
      totalAssessments: row.total_assessments,
    };
  });
}
