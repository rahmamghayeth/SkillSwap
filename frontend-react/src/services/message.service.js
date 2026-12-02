import { apiRequest } from "./api";

export function listMessages(conversationId, { before, limit = 30, signal } = {}) {
  return apiRequest(`/messages/${conversationId}`, { params: { before, limit }, signal });
}

export function sendMessage({ conversationId, content }) {
  return apiRequest("/messages", { method: "POST", body: { conversationId, content } });
}
