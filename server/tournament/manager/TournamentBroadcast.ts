import type { Server as SocketIOServer } from 'socket.io';
import type { Tournament } from '../../tournament/types';

export class TournamentBroadcast {
  broadcast(io: SocketIOServer, t: Tournament, event: string, payload: any) {
    // Sanitize invites by removing timer refs
    if (payload?.bracket) {
      const clean: any = { ...payload.bracket };
      for (const key of ['semi1','semi2','final']) {
        if (clean[key]?.invite?.timerId) {
          const { timerId, ...rest } = clean[key].invite; clean[key].invite = rest;
        }
      }
      payload = { ...payload, bracket: clean, eliminationReasons: (t as any).eliminationReasons };
    } else {
      payload = { ...payload, eliminationReasons: (t as any).eliminationReasons };
    }
    for (const sId of t.sockets) {
      io.sockets.sockets.get(sId)?.emit(event, payload);
    }
  }
}
