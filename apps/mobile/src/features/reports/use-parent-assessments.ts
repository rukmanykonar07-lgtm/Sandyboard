import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/providers/SessionProvider';
import { createDemoAssessments } from './demo-data';
import { getParentAssessmentReport } from './reports-service';

export function useParentAssessments(learnerId: string | null, demo: boolean) {
  const { state } = useSession();
  const userId = state.status === 'signed-in' ? state.session.user.id : null;

  return useQuery({
    queryKey: ['parent-assessments', demo ? 'sample' : userId, learnerId],
    enabled: demo || (!!userId && !!learnerId),
    queryFn: () => {
      if (demo) {
        if (!__DEV__) throw new Error('Sample assessments are only available in development builds.');
        return createDemoAssessments(new Date(), learnerId ?? undefined);
      }
      if (!learnerId) throw new Error('Select a linked learner to view their assessment report.');
      return getParentAssessmentReport(learnerId);
    },
  });
}
