import { useEffect } from "react";
import { Socket } from "socket.io-client";

export function useGameInput(socket: Socket | null) {
  useEffect(() => {
    if (!socket) return;

    const pressedKeys = new Set<string>();

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      // Normalize keys to match server expectations
      const normalizedKey = key === "ArrowUp" || key === "ArrowDown" ? key : key.toLowerCase();
      
      if ((normalizedKey === "w" || normalizedKey === "s" || normalizedKey === "ArrowUp" || normalizedKey === "ArrowDown") && !pressedKeys.has(normalizedKey)) {
        socket.emit("game_input", normalizedKey, true);
        pressedKeys.add(normalizedKey);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key;
      // Normalize keys to match server expectations
      const normalizedKey = key === "ArrowUp" || key === "ArrowDown" ? key : key.toLowerCase();
      
      if (normalizedKey === "w" || normalizedKey === "s" || normalizedKey === "ArrowUp" || normalizedKey === "ArrowDown") {
        socket.emit("game_input", normalizedKey, false);
        pressedKeys.delete(normalizedKey);
      }
    };

    // Add event listeners
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    // Cleanup function
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      pressedKeys.clear();
    };
  }, [socket]);
}