import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useDrawer } from "../../context/DrawerContext";
import { activityService } from "../../services/activityService";

import GradientHeader from "../../components/GradientHeader";
import LoadingScreen from "../../components/LoadingScreen";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import { colors, shadows } from "../../theme/colors";
import { formatRelativeTime } from "../../utils/formatters";
import { getId } from "../../utils/permissions";

const ACTION_ICON = {
  project_created: { icon: "folder-open", color: "#6C20D8", bg: "#F2EBFF" },
  project_updated: { icon: "create", color: "#2563EB", bg: "#DBEAFE" },
  member_added: { icon: "person-add", color: "#16A34A", bg: "#DCFCE7" },
  member_removed: { icon: "person-remove", color: "#DC2626", bg: "#FEE2E2" },
  task_created: { icon: "add-circle", color: "#6C20D8", bg: "#F2EBFF" },
  task_assigned: { icon: "person", color: "#0284C7", bg: "#E0F2FE" },
  task_reassigned: { icon: "swap-horizontal", color: "#2563EB", bg: "#DBEAFE" },
  task_status_changed: { icon: "checkmark-done", color: "#16A34A", bg: "#DCFCE7" },
  task_updated: { icon: "pencil", color: "#EA580C", bg: "#FFF7ED" },
  task_deleted: { icon: "trash", color: "#DC2626", bg: "#FEE2E2" },
  comment_added: { icon: "chatbubble-ellipses", color: "#EA580C", bg: "#FFF7ED" },
};

export default function ActivityLogsScreen({ navigation, route }) {
  const projectId = route.params?.projectId || "";
  const projectName = route.params?.projectName || "";
  const isProjectScoped = Boolean(projectId);

  const { authenticatedRequest } = useAuth();
  const { openDrawer, setActiveRoute } = useDrawer();

  const api = useMemo(
    () => activityService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const loadLogs = useCallback(
    async (targetPage = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");

      try {
        const result = projectId
          ? await api.getProjectActivity(projectId, {
              page: targetPage,
              limit: 20,
            })
          : await api.getAllActivity({ page: targetPage, limit: 20 });

        setLogs((prev) => (append ? [...prev, ...result.logs] : result.logs));
        setPage(result.page);
        setPages(result.pages);
        setTotal(result.total);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [api, projectId]
  );

  useFocusEffect(
    useCallback(() => {
      if (!isProjectScoped) setActiveRoute("Activity");
      loadLogs(1, false);
    }, [loadLogs, isProjectScoped, setActiveRoute])
  );

  return (
    <View style={styles.root}>
      <GradientHeader
        title={isProjectScoped ? "Project Activity" : "Activity Log"}
        subtitle={
          projectName || `${total} recorded event${total === 1 ? "" : "s"}`
        }
        leftIcon={isProjectScoped ? "arrow-back" : "menu"}
        onLeftPress={isProjectScoped ? () => navigation.goBack() : openDrawer}
      />

      <View style={styles.body}>
        <ErrorState message={error} onRetry={() => loadLogs(1, false)} />

        {loading && logs.length === 0 ? (
          <LoadingScreen message="Loading activity log..." />
        ) : (
          <FlatList
            data={logs}
            keyExtractor={(item) => getId(item)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={() => loadLogs(1, false)}
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="time-outline"
                title="No activity recorded yet"
                subtitle="Project updates, task assignments, status changes, and comments will appear here."
              />
            }
            renderItem={({ item }) => {
              const meta = ACTION_ICON[item.action] || {
                icon: "pulse",
                color: colors.primary,
                bg: colors.primaryLight,
              };
              return (
                <View style={[styles.card, shadows.soft]}>
                  <View
                    style={[styles.iconBox, { backgroundColor: meta.bg }]}
                  >
                    <Ionicons name={meta.icon} size={18} color={meta.color} />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.summary}>{item.summary}</Text>
                    <View style={styles.metaRow}>
                      {item.project?.name ? (
                        <Text style={styles.projectTag}>
                          {item.project.name}
                        </Text>
                      ) : null}
                      <Text style={styles.time}>
                        {formatRelativeTime(item.createdAt)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            }}
            ListFooterComponent={
              page < pages ? (
                <TouchableOpacity
                  style={styles.loadMoreBtn}
                  disabled={loadingMore}
                  onPress={() => loadLogs(page + 1, true)}
                >
                  <Text style={styles.loadMoreText}>
                    {loadingMore ? "Loading..." : "Load More"}
                  </Text>
                </TouchableOpacity>
              ) : null
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, paddingHorizontal: 18, paddingTop: 14 },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  summary: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: "600",
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  projectTag: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
  },
  loadMoreBtn: {
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  loadMoreText: {
    color: colors.white,
    fontWeight: "700",
  },
});
