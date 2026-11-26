import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { notificationService } from "../services/notificationService";

const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const { authenticatedRequest } = useAuth();

  const api = useMemo(
    () => notificationService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const count = await api.getUnreadCount();
      setUnreadCount(count);
      return count;
    } catch {
      return 0;
    }
  }, [api]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  const value = useMemo(
    () => ({
      unreadCount,
      setUnreadCount,
      refreshUnreadCount,
      notificationApi: api,
    }),
    [unreadCount, refreshUnreadCount, api]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error("useNotifications must be inside NotificationsProvider");
  }
  return context;
}
