import { apiRequest } from "./api";

export function listUsers({ q, status, page, limit, signal } = {}) {
  return apiRequest("/admin/users", {
    params: { q, status, page, limit },
    signal
  });
}

export function setUserStatus(id, { status, reason }) {
  return apiRequest("/admin/users/" + id, {
    method: "PUT",
    body: { status, reason }
  });
}

export function getDashboard({ signal } = {}) {
  return apiRequest("/admin/dashboard", { signal });
}

export function listReports({ status, page, limit, signal } = {}) {
  return apiRequest("/admin/reports", { params: { status, page, limit }, signal });
}

export function updateReport(id, { status, resolutionNote }) {
  return apiRequest(`/admin/reports/${id}`, { method: "PUT", body: { status, resolutionNote } });
}

export function listAdminExchanges({ status, page, limit, signal } = {}) {
  return apiRequest("/admin/exchanges", { params: { status, page, limit }, signal });
}
