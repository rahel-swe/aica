import { useState } from 'react';
import { readNotebook, type Reaction, type Role } from './model';

// Guests may use the lab before they create an account. Never attach their
// reflections to a future login or send them to the recommendation service.
const storageKey = 'aica.trials.v1';
export function useNotebook() {
  const [notes, setNotes] = useState(() => {
    try {
      return readNotebook(localStorage.getItem(storageKey));
    } catch {
      return {} as ReturnType<typeof readNotebook>;
    }
  });
  const [error, setError] = useState(false);
  function write(role: Role, reaction?: Reaction) {
    const updated = { ...notes };
    if (reaction) updated[role] = reaction;
    else delete updated[role];
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setError(false);
      setNotes(updated);
    } catch {
      setError(true);
    }
  }
  return { notes, write, error };
}
