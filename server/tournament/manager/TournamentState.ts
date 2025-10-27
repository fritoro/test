import type { Tournament } from '../types';

// Ensure required collections/fields exist to avoid undefined checks everywhere
export function ensureDefaults(t: Tournament): Tournament {
  if (!t.playersSockets) t.playersSockets = {};
  if (!t.sockets) t.sockets = [];
  if (!t.players) t.players = [] as any;
  if (!t.eliminationReasons) t.eliminationReasons = {} as any;
  if (!t.playerNames) t.playerNames = {} as any;
  if (t.bracket) {
    t.bracket.semi1 = t.bracket.semi1 || ({} as any);
    t.bracket.semi2 = t.bracket.semi2 || ({} as any);
    t.bracket.final = t.bracket.final || ({} as any);
  }
  return t;
}

// Returns true if user is still participating (not eliminated) in an active tournament
export function isUserActive(userId: string, tournaments: Iterable<Tournament>): boolean {
  for (const t of tournaments) {
    if (!['waiting', 'countdown', 'running'].includes(t.status)) continue;
    if (t.players?.includes(userId) && !(t.eliminated || []).includes(userId)) return true;
  }
  return false;
}

// Returns true if user is in countdown or running (lock periods)
export function isUserLocked(userId: string, tournaments: Iterable<Tournament>): boolean {
  for (const t of tournaments) {
    if (!['countdown', 'running'].includes(t.status)) continue;
    if (!t.players?.includes(userId)) continue;
    if ((t.eliminated || []).includes(userId)) continue;
    return true;
  }
  return false;
}
