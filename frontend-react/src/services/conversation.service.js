import { apiRequest } from "./api";

export function listConversations({ page = 1, limit = 20, signal } = {}) {
  return apiRequest("/conversations", { params: { page, limit }, signal });
}

export function createConversation(participantId) {
  return apiRequest("/conversations", { method: "POST", body: { participantId } });
}

export function markConversationRead(id) {
  return apiRequest(`/conversations/${id}/read`, { method: "PUT" });
}
