import { useEffect, useMemo, useState } from "react";
import useAuth from "../hooks/useAuth";
import { createSocket } from "../services/socket";
import SocketContext from "./SocketContext";

export default function SocketProvider({ children }) {
  const { user, status, markSuspended } = useAuth();
  const active = status === "authenticated" && user?.role === "student";
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!active) {
      setConnected(false);
      setSocket((current) => {
        current?.disconnect();
        return null;
      });
      return undefined;
    }

    const nextSocket = createSocket();
    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);
    const handleSuspended = () => markSuspended();
    nextSocket.on("connect", handleConnect);
    nextSocket.on("disconnect", handleDisconnect);
    nextSocket.on("account:suspended", handleSuspended);
    setSocket(nextSocket);
    nextSocket.connect();

    return () => {
      nextSocket.off("connect", handleConnect);
      nextSocket.off("disconnect", handleDisconnect);
      nextSocket.off("account:suspended", handleSuspended);
      nextSocket.disconnect();
      setConnected(false);
    };
  }, [active, markSuspended, user?.id]);

  const value = useMemo(() => ({ socket, connected }), [socket, connected]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
