import { StateCreator } from "zustand";
import { io, Socket } from "socket.io-client";

type SocketState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "joined"
  | "error";

export interface SocketSlice {
  socket: Socket | null;
  isConnected: boolean;
  socketState: "disconnected" | "connecting" | "connected" | "joined" | "error";
  setSocketState: (socketState: SocketState) => void;
  connect: (url: string, auth?: { accessToken?: string }) => void;
  disconnect: () => void;
}

export const createSocketSlice: StateCreator<
  SocketSlice,
  [],
  [],
  SocketSlice
> = (set, get) => ({
  socket: null,
  isConnected: false,
  socketState: "disconnected",
  setSocketState: (socketState: SocketState) => set({ socketState }),
  connect: (url, auth) => {
    const existingSocket = get().socket;
    if (existingSocket) {
      existingSocket.disconnect();
    }

    set({ socketState: "connecting" });

    const socketOptions: any = {
      autoConnect: false,
      withCredentials: true,
      transports: ["websocket", "polling"],
      timeout: 12000,
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    };

    // Add authentication if provided
    if (auth?.accessToken) {
      socketOptions.auth = {
        accessToken: auth.accessToken,
      };
    }

    const socket = io(url, socketOptions);
    set({ socket });
    // Only connect after setup so all handlers are attached
    socket.connect();

    socket.on("connect", () => {
      set({ isConnected: true, socketState: "connected" });
      console.log("[Socket] Connected, socket ID:", socket.id);

      // Emit a small debug ping so we can confirm identity server-side
      try {
        socket.emit("debug_ping", { t: Date.now() });
      } catch {}

      // Attempt auto-join if user already present
      const state: any = get();
      const userId = state.user?.id;
      if (userId && !state.hasJoined) {
        try {
          console.log("[Socket] Auto-joining with userId:", userId);
          setTimeout(() => {
            socket.emit("join", userId, (response?: any) => {
              if (response?.success !== false) {
                set({ socketState: "joined" });
                console.log("[Socket] Join successful");

                // NOW emit user_online after successful join
                try {
                  socket.emit("user_online", String(userId));
                  console.log(
                    "[Socket] Emitted user_online for userId:",
                    userId
                  );
                } catch (e) {
                  console.error("[Socket] Failed to emit user_online:", e);
                }
              } else {
                console.error("[Socket] Join failed:", response);
              }
            });
          }, 100);
          (set as any)({ hasJoined: true });
        } catch (e) {
          console.error("[Socket] Join error:", e);
        }
      }

      try {
        if (typeof state.initializeGameEvents === "function") {
          state.initializeGameEvents();
        }
      } catch (e) {
        // Silent fail
      }
    });

    socket.on("disconnect", () => {
      console.log("[Socket] Disconnected");
      set({ isConnected: false, socketState: "disconnected" });
      // Reset hasJoined flag so we can rejoin on reconnect
      (set as any)({ hasJoined: false });
    });

    // Handle authentication errors
    socket.on("connect_error", (error) => {
      set({ socketState: "error" });
      if (
        error.message === "Authentication required" ||
        error.message === "Invalid token" ||
        error.message === "Token expired"
      ) {
        // Handle authentication failure - user needs to login again
      }
    });
  },
  disconnect: () => {
    const s = get().socket;
    try {
      s?.disconnect();
      set({ socketState: "disconnected" });
    } catch {}
    set({ socket: null, isConnected: false });
  },
});
