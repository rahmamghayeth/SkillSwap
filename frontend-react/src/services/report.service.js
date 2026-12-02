import { apiRequest } from "./api";

export function createReport({ reportedUserId, reason, description }) {
  return apiRequest("/reports", { method: "POST", body: { reportedUserId, reason, description } });
}
