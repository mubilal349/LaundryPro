const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status = 500, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let tokenProvider = null;

export const setApiTokenProvider = (provider) => {
  tokenProvider = typeof provider === "function" ? provider : null;
};

const getAuthHeaders = async () => {
  if (!tokenProvider) {
    return {};
  }

  const token = await tokenProvider();

  return token ? { Authorization: `Bearer ${token}` } : {};
};

const parseResponse = async (response) => {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text || null;
};

export const apiRequest = async (
  endpoint,
  { method = "GET", body, headers = {}, signal } = {},
) => {
  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const authHeaders = await getAuthHeaders();

  const requestHeaders = {
    Accept: "application/json",
    ...authHeaders,
    ...headers,
  };

  const options = {
    method,
    headers: requestHeaders,
    signal,
  };

  if (body !== undefined) {
    if (body instanceof FormData) {
      options.body = body;
    } else {
      requestHeaders["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${normalizedEndpoint}`, options);
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      "Unable to connect to the server. Please check your connection and try again.",
      { status: 0 },
    );
  }

  const data = await parseResponse(response);

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}.`;

    throw new ApiError(message, {
      status: response.status,
      data,
    });
  }

  return data;
};

export const apiClient = {
  get: (endpoint, options = {}) =>
    apiRequest(endpoint, { ...options, method: "GET" }),

  post: (endpoint, body, options = {}) =>
    apiRequest(endpoint, { ...options, method: "POST", body }),

  put: (endpoint, body, options = {}) =>
    apiRequest(endpoint, { ...options, method: "PUT", body }),

  patch: (endpoint, body, options = {}) =>
    apiRequest(endpoint, { ...options, method: "PATCH", body }),

  delete: (endpoint, options = {}) =>
    apiRequest(endpoint, { ...options, method: "DELETE" }),
};

export default apiClient;
