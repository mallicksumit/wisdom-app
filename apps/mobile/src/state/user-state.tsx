/**
 * Reader state: bookmarks, progress, streak and journal.
 *
 * Stored on-device for now so the app works signed-out. When Google sign-in
 * lands, this syncs to the user_progress / bookmarks / journal_entries tables
 * (RLS keeps them private to the user).
 *
 * `demoPremium` only exists in demo mode to preview premium lessons. In live
 * mode entitlement is decided by the backend and never by the client.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface JournalEntry {
  id: string;
  lessonSlug: string | null;
  lessonTitle: string | null;
  body: string;
  createdAt: string;
}

interface PersistedState {
  bookmarks: string[];
  completed: Record<string, string>; // slug -> ISO date completed
  lastLesson: string | null;
  journal: JournalEntry[];
  listenedSeconds: number;
  demoPremium: boolean;
}

const EMPTY: PersistedState = {
  bookmarks: [],
  completed: {},
  lastLesson: null,
  journal: [],
  listenedSeconds: 0,
  demoPremium: false,
};

const KEY = 'wisdom.user-state.v1';

export const dayKey = (d: Date) => d.toISOString().slice(0, 10);

/** Consecutive days (ending today or yesterday) with at least one completed lesson. */
export function computeStreak(completedDates: string[], today = new Date()): number {
  const days = new Set(completedDates.map((d) => d.slice(0, 10)));
  const cursor = new Date(today);
  if (!days.has(dayKey(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

interface UserState extends PersistedState {
  ready: boolean;
  streak: number;
  isBookmarked(slug: string): boolean;
  toggleBookmark(slug: string): void;
  markOpened(slug: string): void;
  markCompleted(slug: string): void;
  addListening(seconds: number): void;
  addJournal(entry: Omit<JournalEntry, 'id' | 'createdAt'>): void;
  setDemoPremium(on: boolean): void;
  reset(): void;
}

const Ctx = createContext<UserState | null>(null);

export function UserStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setState({ ...EMPTY, ...(JSON.parse(raw) as PersistedState) }))
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((fn: (s: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<UserState>(
    () => ({
      ...state,
      ready,
      streak: computeStreak(Object.values(state.completed)),
      isBookmarked: (slug) => state.bookmarks.includes(slug),
      toggleBookmark: (slug) =>
        update((s) => ({
          ...s,
          bookmarks: s.bookmarks.includes(slug) ? s.bookmarks.filter((b) => b !== slug) : [slug, ...s.bookmarks],
        })),
      markOpened: (slug) => update((s) => (s.lastLesson === slug ? s : { ...s, lastLesson: slug })),
      markCompleted: (slug) =>
        update((s) => (s.completed[slug] ? s : { ...s, completed: { ...s.completed, [slug]: new Date().toISOString() } })),
      addListening: (seconds) => update((s) => ({ ...s, listenedSeconds: s.listenedSeconds + seconds })),
      addJournal: (entry) =>
        update((s) => ({
          ...s,
          journal: [{ ...entry, id: String(Date.now()), createdAt: new Date().toISOString() }, ...s.journal],
        })),
      setDemoPremium: (on) => update((s) => ({ ...s, demoPremium: on })),
      reset: () => update(() => EMPTY),
    }),
    [state, ready, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useUserState() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUserState must be used inside UserStateProvider');
  return v;
}
