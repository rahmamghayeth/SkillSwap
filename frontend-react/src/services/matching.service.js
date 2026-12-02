import { apiRequest } from "./api";

export function listMatches({ mutualOnly = false, page = 1, limit = 8, signal } = {}) {
  return apiRequest("/matching", { params: { mutualOnly, page, limit }, signal });
}
