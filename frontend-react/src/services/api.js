const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let unauthorizedHandler = () => {};

export class ApiError extends Error {
  constructor({ status, code, message, errors }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : () => {};
}

function createQueryString(params) {
  if (!params) return "";

  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return query ? "?" + query : "";
}

function shouldHandleUnauthorized(path, method) {
  const authPublicRequest = (method === "POST" && (path === "/auth/login" || path === "/auth/register")) || (method === "GET" && path === "/auth/me");
  return !authPublicRequest;
}

export async function apiRequest(path, { method = "GET", body, signal, params, headers = {} } = {}) {
  const requestMethod = method.toUpperCase();
  let response;

  try {
    response = await fetch(API_URL + path + createQueryString(params), {
      method: requestMethod,
      credentials: "include",
      signal,
      headers: {
        "Content-Type": "application/json",
        ...headers
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;

    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Impossible de joindre le serveur."
    });
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new ApiError({
      status: response.status,
      code: data.code || "REQUEST_ERROR",
      message: data.message || "Une erreur est survenue.",
      errors: data.errors
    });

    if (error.status === 401 && error.code === "UNAUTHENTICATED" && shouldHandleUnauthorized(path, requestMethod)) {
      unauthorizedHandler();
    }

    throw error;
  }

  return data;
}
