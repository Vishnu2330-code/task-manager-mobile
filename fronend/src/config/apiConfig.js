import { NativeModules, Platform } from "react-native";

const FALLBACK_API_URL = "http://192.168.1.39:5000/api";

function resolveApiUrl() {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    const host = window.location?.hostname;
    if (host) {
      return `http://${host}:5000/api`;
    }
  }

  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (typeof scriptURL === "string") {
    const match = scriptURL.match(/^https?:\/\/([^/:]+)/);
    const host = match?.[1];
    if (
      host &&
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) &&
      host !== "127.0.0.1"
    ) {
      return `http://${host}:5000/api`;
    }
  }

  return FALLBACK_API_URL;
}

export const API_URL = resolveApiUrl();
