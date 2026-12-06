import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

type SessionState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'demo' }
  | { status: 'signed-in'; session: Session };

type SessionContextValue = {
  state: SessionState;
  requestEmailCode: (email: string) => Promise<void>;
  verifyEmailCode: (email: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  startDemo: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<SessionState>({ status: 'loading' });
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!supabase) {
      setState({ status: 'signed-out' });
      return () => {
        mounted = false;
      };
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error || !data.session) setState({ status: 'signed-out' });
        else {
          lastUserId.current = data.session.user.id;
          setState({ status: 'signed-in', session: data.session });
        }
      })
      .catch(() => {
        if (mounted) setState({ status: 'signed-out' });
      });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !session) {
        queryClient.clear();
        lastUserId.current = null;
        setState({ status: 'signed-out' });
      } else {
        if (lastUserId.current && lastUserId.current !== session.user.id) queryClient.clear();
        lastUserId.current = session.user.id;
        setState({ status: 'signed-in', session });
      }
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [queryClient]);

  const requestEmailCode = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Sandyboard is not connected to its data service yet.');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
  }, []);

  const verifyEmailCode = useCallback(async (email: string, code: string) => {
    if (!supabase) throw new Error('Sandyboard is not connected to its data service yet.');
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: 'email',
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    queryClient.clear();
    if (state.status === 'demo') {
      setState({ status: 'signed-out' });
      return;
    }
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    setState({ status: 'signed-out' });
  }, [queryClient, state.status]);

  const startDemo = useCallback(() => {
    if (!__DEV__) return;
    queryClient.clear();
    setState({ status: 'demo' });
  }, [queryClient]);

  const value = useMemo(
    () => ({ state, requestEmailCode, verifyEmailCode, signOut, startDemo }),
    [state, requestEmailCode, verifyEmailCode, signOut, startDemo],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider.');
  return value;
}
