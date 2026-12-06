import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/providers/SessionProvider';
import { createDemoFeeLedger } from './demo-fees';
import { getParentFeeLedger } from './fees-service';

export function useParentFees(learnerId: string | null, demo: boolean) {
  const { state } = useSession();
  const userId = state.status === 'signed-in' ? state.session.user.id : null;
  return useQuery({
    queryKey: ['parent-fees', demo ? 'sample' : userId, learnerId],
    enabled: demo || (!!userId && !!learnerId),
    queryFn: () => {
      if (demo) {
        if (!__DEV__) throw new Error('Sample fee data is only available in development builds.');
        if (!learnerId) throw new Error('Choose a learner before viewing fee records.');
        return createDemoFeeLedger(learnerId);
      }
      if (!learnerId) throw new Error('Choose a linked learner before viewing fee records.');
      return getParentFeeLedger(learnerId);
    },
  });
}
