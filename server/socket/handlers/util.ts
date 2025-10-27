export type SocketMaps = {
  socketToUser: Map<string, string>;
  socketToRoom: Map<string, string>;
  userConnectionCounts: Map<string, number>;
  userInitialized: Set<string>;
  matchmakingQueue: string[];
  onlineUsers: string[];
};

export function createSocketMaps(): SocketMaps {
  return {
    socketToUser: new Map(),
    socketToRoom: new Map(),
    userConnectionCounts: new Map(),
    userInitialized: new Set(),
    matchmakingQueue: [],
    onlineUsers: [],
  };
}
