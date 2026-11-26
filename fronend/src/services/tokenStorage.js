import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const REFRESH_KEY = "task_manager_refresh_token";
const REMEMBER_PREFIX = "task_manager_email_";
const webMemory = {};

async function setValue(key, value) {
  if (Platform.OS === "web") {
    webMemory[key] = value;
    try {
      window.localStorage?.setItem(key, value);
    } catch {
      // Ignore storage restrictions
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getValue(key) {
  if (Platform.OS === "web") {
    try {
      return window.localStorage?.getItem(key) || webMemory[key] || null;
    } catch {
      return webMemory[key] || null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function deleteValue(key) {
  if (Platform.OS === "web") {
    delete webMemory[key];
    try {
      window.localStorage?.removeItem(key);
    } catch {
      // Ignore storage restrictions
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const saveRefreshToken = (token) => setValue(REFRESH_KEY, token);
export const getRefreshToken = () => getValue(REFRESH_KEY);
export const removeRefreshToken = () => deleteValue(REFRESH_KEY);

export const saveRememberedEmail = (role, email) =>
  setValue(`${REMEMBER_PREFIX}${role}`, email);
export const getRememberedEmail = (role) =>
  getValue(`${REMEMBER_PREFIX}${role}`);
export const removeRememberedEmail = (role) =>
  deleteValue(`${REMEMBER_PREFIX}${role}`);
