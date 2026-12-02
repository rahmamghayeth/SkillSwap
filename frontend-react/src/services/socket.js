import { io } from "socket.io-client";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const origin = new URL(apiUrl).origin;

export function createSocket() {
  return io(origin, {
    withCredentials: true,
    transports: ["websocket", "polling"],
    autoConnect: false
  });
}
