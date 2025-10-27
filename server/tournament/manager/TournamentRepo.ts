import { upsertTournament, loadTournaments } from '../../models/Tournaments';
import type { Tournament } from '../types';

// Handles persistence concerns for tournaments (DB reads/writes and serialization hygiene)
export class TournamentRepo {
  // Load all tournaments from DB as plain Tournament objects
  async loadAll(): Promise<Tournament[]> {
    const records = await loadTournaments();
    return (records as Tournament[]) || [];
  }

  // Persist the provided tournaments, stripping any non-serializable runtime fields
  persistAll(tournaments: Iterable<Tournament>): void {
    for (const t of tournaments) {
      const copy: any = { ...t };
      if (copy.bracket) {
        const cleanBracket: any = {};
        for (const key of ['semi1', 'semi2', 'final'] as const) {
          const m: any = copy.bracket[key];
          if (!m) continue;
          const { invite, ...restMatch } = m;
          if (invite) {
            const { timerId, ...restInvite } = invite as any;
            cleanBracket[key] = { ...restMatch, invite: restInvite };
          } else {
            cleanBracket[key] = { ...restMatch };
          }
        }
        copy.bracket = cleanBracket;
      }
      upsertTournament(copy);
    }
  }
}
