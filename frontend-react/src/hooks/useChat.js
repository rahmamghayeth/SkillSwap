import { useCallback, useEffect, useRef, useState } from "react";
import useAuth from "./useAuth";
import useInterval from "./useInterval";
import useMessaging from "./useMessaging";
import useSocket from "./useSocket";
import { listMessages, sendMessage } from "../services/message.service";

function mapError(error) {
  if (error.code === "NOT_FOUND") return "Conversation introuvable ou indisponible.";
  if (error.code === "RATE_LIMITED") return "Vous envoyez trop de messages. Patientez un instant.";
  if (error.code === "NETWORK_ERROR") return "Impossible de joindre le serveur.";
  if (error.code === "VALIDATION_ERROR") return "Message invalide (1 à 2000 caractères).";
  return "Une erreur est survenue. Réessayez.";
}

function mergeMessages(current, incoming) {
  const byId = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => byId.set(message.id, { ...byId.get(message.id), ...message }));
  return [...byId.values()].sort((first, second) => new Date(first.createdAt) - new Date(second.createdAt));
}

export default function useChat(conversationId) {
  const { user } = useAuth();
  const messaging = useMessaging();
  const { socket, connected } = useSocket();
  const markRead = messaging?.markRead;
  const upsertFromMessage = messaging?.upsertFromMessage;
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(Boolean(conversationId));
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesRef = useRef([]);
  const requestRef = useRef(0);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const markIncomingRead = useCallback(async (items) => {
    if (items.some((message) => String(message.senderId) !== String(user?.id))) {
      try {
        await markRead?.(conversationId);
        setMessages((current) => current.map((message) => String(message.senderId) === String(user?.id) ? message : { ...message, readAt: message.readAt || new Date().toISOString() }));
      } catch (requestError) {
        setError(mapError(requestError));
      }
    }
  }, [conversationId, markRead, user?.id]);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setHasMore(false);
      setLoading(false);
      setError("");
      return undefined;
    }
    const controller = new AbortController();
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setLoading(true);
    setError("");
    setMessages([]);
    async function loadInitial() {
      try {
        const response = await listMessages(conversationId, { limit: 30, signal: controller.signal });
        if (!controller.signal.aborted && requestRef.current === requestId) {
          setMessages(response.messages || []);
          setHasMore(Boolean(response.hasMore));
          await markIncomingRead(response.messages || []);
        }
      } catch (requestError) {
        if (!controller.signal.aborted && requestRef.current === requestId) setError(mapError(requestError));
      } finally {
        if (!controller.signal.aborted && requestRef.current === requestId) setLoading(false);
      }
    }
    loadInitial();
    return () => controller.abort();
  }, [conversationId, markIncomingRead]);

  const loadOlder = useCallback(async () => {
    const oldest = messagesRef.current[0];
    if (!conversationId || !oldest || !hasMore || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const response = await listMessages(conversationId, { before: oldest.id, limit: 30 });
      setMessages((current) => mergeMessages(current, response.messages || []));
      setHasMore(Boolean(response.hasMore));
    } catch (requestError) {
      setError(mapError(requestError));
    } finally {
      setLoadingOlder(false);
    }
  }, [conversationId, hasMore, loadingOlder]);

  const receiveMessage = useCallback((message) => {
    if (message.conversationId !== conversationId) return;
    const isNew = !messagesRef.current.some((item) => item.id === message.id);
    setMessages((current) => mergeMessages(current, [message]));
    if (isNew && String(message.senderId) !== String(user?.id)) markIncomingRead([message]);
  }, [conversationId, markIncomingRead, user?.id]);

  const poll = useCallback(async () => {
    if (!conversationId) return;
    try {
      const response = await listMessages(conversationId, { limit: 30 });
      const incoming = response.messages || [];
      const priorIds = new Set(messagesRef.current.map((message) => message.id));
      setMessages((current) => mergeMessages(current, incoming));
      const newIncoming = incoming.filter((message) => !priorIds.has(message.id) && String(message.senderId) !== String(user?.id));
      if (newIncoming.length) await markIncomingRead(newIncoming);
    } catch (requestError) {
      setError(mapError(requestError));
    }
  }, [conversationId, markIncomingRead, user?.id]);

  useInterval(poll, conversationId ? (connected ? 60000 : 5000) : null);

  useEffect(() => {
    if (!socket || !conversationId) return undefined;
    const handleMessage = ({ message, conversationId: eventConversationId }) => {
      if (eventConversationId === conversationId) receiveMessage(message);
    };
    const handleRead = ({ conversationId: eventConversationId, readerId, readAt }) => {
      if (eventConversationId !== conversationId) return;
      setMessages((current) => current.map((message) => String(message.senderId) === String(user?.id) && String(readerId) !== String(user?.id) ? { ...message, readAt } : message));
    };
    const handleConnect = () => poll();
    socket.on("message:new", handleMessage);
    socket.on("message:read", handleRead);
    socket.on("connect", handleConnect);
    if (connected) poll();
    return () => {
      socket.off("message:new", handleMessage);
      socket.off("message:read", handleRead);
      socket.off("connect", handleConnect);
    };
  }, [socket, connected, conversationId, poll, receiveMessage, user?.id]);

  const send = useCallback(async (content) => {
    const trimmed = content.trim();
    if (!trimmed) {
      setError("Message invalide (1 à 2000 caractères).");
      return false;
    }
    setSending(true);
    setError("");
    try {
      const response = await sendMessage({ conversationId, content: trimmed });
      receiveMessage(response.message);
      upsertFromMessage?.(response.message);
      return true;
    } catch (requestError) {
      setError(mapError(requestError));
      return false;
    } finally {
      setSending(false);
    }
  }, [conversationId, upsertFromMessage, receiveMessage]);

  return { messages, hasMore, loading, loadingOlder, sending, error, send, loadOlder, receiveMessage };
}
