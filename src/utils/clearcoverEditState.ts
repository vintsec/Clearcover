import { useState, useCallback } from 'react';

export interface EditStateHook<T> {
  draft: T;
  isDirty: boolean;
  updateDraft: (updater: Partial<T> | ((prev: T) => T)) => void;
  commitDraft: () => void;
  resetDraft: () => void;
}

export function useClearcoverEditState<T>(initialValue: T): [T, EditStateHook<T>] {
  const [committed, setCommitted] = useState<T>(initialValue);
  const [draft, setDraft] = useState<T>(initialValue);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(committed);

  const updateDraft = useCallback((updater: Partial<T> | ((prev: T) => T)) => {
    setDraft(prev => {
      if (typeof updater === 'function') {
        return (updater as (p: T) => T)(prev);
      }
      return { ...prev, ...updater };
    });
  }, []);

  const commitDraft = useCallback(() => {
    setCommitted(draft);
  }, [draft]);

  const resetDraft = useCallback(() => {
    setDraft(committed);
  }, [committed]);

  return [
    draft,
    {
      draft,
      isDirty,
      updateDraft,
      commitDraft,
      resetDraft,
    },
  ];
}
