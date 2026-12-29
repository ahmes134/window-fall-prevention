import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';

import { createMockState } from '../data/mock';
import type { AppState } from '../data/types';
import { reducer, type Action } from './reducer';

const Context = createContext<{ state: AppState; dispatch: Dispatch<Action> } | null>(null);

export function GuardianProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => createMockState(Date.now()));

  useEffect(() => {
    const timer = setInterval(() => dispatch({ type: 'TICK', now: Date.now() }), 100);
    return () => clearInterval(timer);
  }, []);

  return <Context.Provider value={{ state, dispatch }}>{children}</Context.Provider>;
}

export function useGuardian() {
  const value = useContext(Context);
  if (!value) throw new Error('useGuardian must be used inside GuardianProvider');
  return value;
}

/** Current time, refreshed once a second while `active`. */
export function useNow(active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}
