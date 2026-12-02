import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useAuth from "../hooks/useAuth";
import useInterval from "../hooks/useInterval";
import useSocket from "../hooks/useSocket";
import { createConversation, listConversations, markConversationRead } from "../services/conversation.service";
import MessagingContext from "./MessagingContext";

function sortConversations(conversations) {
  return [...conversations].sort((first, second) => new Date(second.updatedAt) - new Date(first.updatedAt));
}

export default function MessagingProvider({ children }) {
  const { user, status } = useAuth();
  const { socket, connected } = useSocket();
  const active = status === "authenticated" && user?.role === "student";
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const activeRef = useRef(active);
  const conversationIdsRef = useRef(new Set());

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    conversationIdsRef.current = new Set(conversations.map((conversation) => conversation.id));
  }, [conversations]);

  const refresh = useCallback(async () => {
    if (!activeRef.current) return;
    setLoading(true);
    try {
      const response = await listConversations({ page: 1, limit: 50 });
      if (activeRef.current) {
        setConversations(response.conversations || []);
        setError("");
      }
    } catch (requestError) {
      if (activeRef.current) setError(requestError.code === "NETWORK_ERROR" ? "Impossible de joindre le serveur." : "Impossible de charger les messages.");
    } finally {
      if (activeRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!active) {
      setConversations([]);
      setLoading(false);
      setError("");
      return undefined;
    }
    refresh();
    return undefined;
  }, [active, refresh]);

  useInterval(refresh, active ? (connected ? 120000 : 30000) : null);

  const markRead = useCallback(async (conversationId) => {
    await markConversationRead(conversationId);
    setConversations((current) => current.map((conversation) => conversation.id === conversationId ? { ...conversation, unreadCount: 0 } : conversation));
  }, []);

  const startConversation = useCallback(async (participantId) => {
    const response = await createConversation(participantId);
    const conversation = response.conversation;
    setConversations((current) => sortConversations([conversation, ...current.filter((item) => item.id !== conversation.id)]));
    return conversation;
  }, []);

  const upsertFromMessage = useCallback((message) => {
    const senderIsMe = String(message.senderId) === String(user?.id);
    if (!conversationIdsRef.current.has(message.conversationId)) {
      refresh();
      return;
    }
    setConversations((current) => {
      const existing = current.find((conversation) => conversation.id === message.conversationId);
      if (!existing) return current;
      const updated = {
        ...existing,
        lastMessage: { content: message.content, senderId: message.senderId, createdAt: message.createdAt },
        updatedAt: message.createdAt,
        unreadCount: senderIsMe ? existing.unreadCount : existing.unreadCount + 1
      };
      return sortConversations([updated, ...current.filter((conversation) => conversation.id !== updated.id)]);
    });
  }, [refresh, user?.id]);

  useEffect(() => {
    if (!socket || !active) return undefined;
    const handleMessage = ({ message }) => upsertFromMessage(message);
    const handleConnect = () => refresh();
    socket.on("message:new", handleMessage);
    socket.on("connect", handleConnect);
    if (connected) refresh();
    return () => {
      socket.off("message:new", handleMessage);
      socket.off("connect", handleConnect);
    };
  }, [socket, active, connected, refresh, upsertFromMessage]);

  const value = useMemo(() => ({
    conversations,
    unreadTotal: conversations.reduce((total, conversation) => total + (conversation.unreadCount || 0), 0),
    loading,
    error,
    refresh,
    markRead,
    startConversation,
    upsertFromMessage
  }), [conversations, loading, error, refresh, markRead, startConversation, upsertFromMessage]);

  return <MessagingContext.Provider value={value}>{children}</MessagingContext.Provider>;
}
