import { apiRequest } from "./api";

export function listExchanges({ status, direction, page, limit, signal } = {}) {
  return apiRequest("/exchanges", { params: { status, direction, page, limit }, signal });
}

export function createExchange({ targetSkillId, offeredSkillId, message }) {
  return apiRequest("/exchanges", { method: "POST", body: { targetSkillId, offeredSkillId, message } });
}

export function respondToExchange(id, status) {
  return apiRequest(`/exchanges/${id}`, { method: "PUT", body: { status } });
}

export function completeExchange(id) {
  return apiRequest(`/exchanges/${id}/complete`, { method: "PUT" });
}
