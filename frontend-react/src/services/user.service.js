import { apiRequest } from "./api";

export function updateMe(payload) {
  return apiRequest("/users/me", { method: "PUT", body: payload });
}

export function getUser(id, { signal } = {}) {
  return apiRequest(`/users/${id}`, { signal });
}

export function getMyDashboard({ signal } = {}) {
  return apiRequest("/users/me/dashboard", { signal });
}
