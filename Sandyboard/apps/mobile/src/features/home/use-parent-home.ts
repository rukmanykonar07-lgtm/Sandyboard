import { useQuery } from '@tanstack/react-query';
import { createDemoHomeSnapshot } from './demo-data';
import { getParentHomeSnapshot } from './home-service';
import { useSession } from '@/providers/SessionProvider';

export function useParentHome() {
  const { state } = useSession();
  const demo = state.status === 'demo';
  const userId = state.status === 'signed-in' ? state.session.user.id : null;
  const enabled = demo || userId !== null;

  const query = useQuery({
    queryKey: ['parent-home', demo ? 'sample' : userId],
    enabled,
    queryFn: () => {
      if (demo) {
        if (!__DEV__) throw new Error('The sample view is only available in development builds.');
        return createDemoHomeSnapshot();
      }
      if (!userId) throw new Error('Sign in to view the learners linked to your account.');
      return getParentHomeSnapshot(userId);
    },
  });

  return { ...query, demo };
}
