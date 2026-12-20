import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";

export function connectSocket(token: string): Socket {
  if (!token) {
    throw new Error("Socket authentication token is required.");
  }

  // Reuse existing socket connection.
  if (socket) {
    const currentToken = socket.auth as { token?: string };

    // Update authentication if token changed.
    if (currentToken?.token !== token) {
      socket.auth = { token };

      if (socket.connected) {
        socket.disconnect();
      }
    }

    // Connect if disconnected.
    if (!socket.connected) {
      socket.connect();
    }

    return socket;
  }

  // Create new socket connection.
  socket = io(SOCKET_URL, {
    auth: {
      token,
    },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
  });

  socket.on("connect", () => {
    console.log("Socket connected:", socket?.id);
  });

  socket.on("connect_error", (error) => {
    console.error("Socket connection error:", error.message);
  });

  socket.on("disconnect", (reason) => {
    console.log("Socket disconnected:", reason);
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
