import type { Server as IOServer } from 'socket.io';

let ioInstance: IOServer | null = null;

export function setIO(io: IOServer) {
  ioInstance = io;
}

export function getIO(): IOServer {
  if (!ioInstance) {
    throw new Error('Socket.IO instance not initialized yet');
  }
  return ioInstance;
}
