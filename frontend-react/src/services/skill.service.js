import { apiRequest } from "./api";

export function listSkills(params = {}, { signal } = {}) {
  return apiRequest("/skills", { params, signal });
}

export function getSkill(id, { signal } = {}) {
  return apiRequest(`/skills/${id}`, { signal });
}

export function createSkill(payload) {
  return apiRequest("/skills", { method: "POST", body: payload });
}

export function updateSkill(id, payload) {
  return apiRequest(`/skills/${id}`, { method: "PUT", body: payload });
}

export function deleteSkill(id) {
  return apiRequest(`/skills/${id}`, { method: "DELETE" });
}
