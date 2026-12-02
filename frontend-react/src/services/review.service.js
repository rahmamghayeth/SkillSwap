import { apiRequest } from "./api";

export function createReview({ exchangeId, rating, comment }) {
  return apiRequest("/reviews", { method: "POST", body: { exchangeId, rating, comment } });
}

export function listReviews(userId, { page, limit, signal } = {}) {
  return apiRequest(`/reviews/${userId}`, { params: { page, limit }, signal });
}
