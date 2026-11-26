import axios from "axios";
import { API_URL } from "../config/apiConfig";

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

export async function apiRequest(
  path,
  { method = "GET", body, token, params } = {}
) {
  if (!API_URL) {
    throw new Error("EXPO_PUBLIC_API_URL is missing");
  }

  try {
    const response = await apiClient.request({
      url: path,
      method,
      params,
      ...(body !== undefined ? { data: body } : {}),
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    return response.data ?? {};
  } catch (err) {
    if (err.response) {
      const status = err.response.status;
      const data = err.response.data || {};
      const message =
        typeof data.message === "string"
          ? data.message
          : `Request failed (${status})`;
      const error = new Error(message);
      error.status = status;
      error.data = data;
      throw error;
    }

    throw new Error(
      `Cannot connect to the server (${API_URL}). Verify the backend is running and your device is on the same Wi-Fi network.`
    );
  }
}

export const authApi = {
  health: () => apiRequest("/health"),

  login: (email, password) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: { email, password },
    }),

  signup: (data) =>
    apiRequest("/auth/signup", {
      method: "POST",
      body: data,
    }),

  refresh: (refreshToken) =>
    apiRequest("/auth/refresh", {
      method: "POST",
      body: { refreshToken },
    }),

  me: (accessToken) =>
    apiRequest("/auth/me", {
      token: accessToken,
    }),

  logout: (refreshToken) =>
    apiRequest("/auth/logout", {
      method: "POST",
      body: { refreshToken },
    }),

  forgotPassword: (email) =>
    apiRequest("/auth/forgot-password", {
      method: "POST",
      body: { email },
    }),

  resetPassword: (token, newPassword) =>
    apiRequest("/auth/reset-password", {
      method: "POST",
      body: { token, newPassword },
    }),
};
