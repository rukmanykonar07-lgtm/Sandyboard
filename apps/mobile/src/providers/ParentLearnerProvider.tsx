import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

type ParentLearnerSelection = {
  selectedLearnerId: string | null;
  setSelectedLearnerId: (id: string | null) => void;
};

const ParentLearnerContext = createContext<ParentLearnerSelection | null>(null);

export function ParentLearnerProvider({ children }: PropsWithChildren) {
  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(null);
  const value = useMemo(() => ({ selectedLearnerId, setSelectedLearnerId }), [selectedLearnerId]);
  return <ParentLearnerContext.Provider value={value}>{children}</ParentLearnerContext.Provider>;
}

export function useParentLearnerSelection() {
  const value = useContext(ParentLearnerContext);
  if (!value) throw new Error('useParentLearnerSelection must be used inside ParentLearnerProvider.');
  return value;
}
