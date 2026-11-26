import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  SectionList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { useDrawer } from "../../context/DrawerContext";
import { useNotifications } from "../../context/NotificationsContext";

import GradientHeader from "../../components/GradientHeader";
import NotificationCard from "../../components/NotificationCard";
import LoadingScreen from "../../components/LoadingScreen";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import { colors } from "../../theme/colors";
import { groupNotificationsByDate } from "../../utils/formatters";
import { getId } from "../../utils/permissions";

export default function NotificationsScreen({ navigation }) {
  const { setActiveRoute } = useDrawer();
  const { notificationApi, unreadCount, setUnreadCount } = useNotifications();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await notificationApi.getNotifications({
        page: 1,
        limit: 50,
      });
      setItems(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [notificationApi, setUnreadCount]);

  useFocusEffect(
    useCallback(() => {
      setActiveRoute("Notifications");
      loadNotifications();
    }, [loadNotifications, setActiveRoute])
  );

  const sections = useMemo(() => groupNotificationsByDate(items), [items]);

  const handlePressItem = async (item) => {
    if (!item.read) {
      try {
        const res = await notificationApi.markAsRead(getId(item));
        setItems((prev) =>
          prev.map((n) => (getId(n) === getId(item) ? { ...n, read: true } : n))
        );
        if (typeof res.unreadCount === "number") {
          setUnreadCount(res.unreadCount);
        }
      } catch {
        // Non-fatal
      }
    }

    if (item.task) {
      navigation.navigate("TaskDetails", { taskId: getId(item.task) });
    } else if (item.project) {
      navigation.navigate("ProjectDetails", {
        projectId: getId(item.project),
        projectName: item.project?.name,
      });
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      await notificationApi.markAllAsRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      Alert.alert("Action Failed", err.message);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Notifications"
        subtitle={
          unreadCount > 0
            ? `${unreadCount} unread alert${unreadCount === 1 ? "" : "s"}`
            : "You're all caught up"
        }
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightComponent={
          unreadCount > 0 ? (
            <TouchableOpacity
              style={styles.markAllBtn}
              onPress={handleMarkAll}
              disabled={markingAll}
            >
              <Text style={styles.markAllText}>
                {markingAll ? "..." : "Mark all read"}
              </Text>
            </TouchableOpacity>
          ) : null
        }
      />

      <View style={styles.body}>
        <ErrorState message={error} onRetry={loadNotifications} />

        {loading && items.length === 0 ? (
          <LoadingScreen message="Loading notifications..." />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => getId(item)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={loadNotifications}
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="notifications-off-outline"
                title="No notifications yet"
                subtitle="Task assignments, status updates, and comments will appear here."
              />
            }
            renderSectionHeader={({ section }) => (
              <Text style={styles.sectionHeader}>{section.title}</Text>
            )}
            renderItem={({ item }) => (
              <NotificationCard
                item={item}
                onPress={() => handlePressItem(item)}
              />
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  markAllBtn: {
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  markAllText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  body: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 12,
    marginBottom: 8,
  },
});
