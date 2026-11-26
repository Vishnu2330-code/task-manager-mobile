import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../context/AuthContext";
import { useDrawer } from "../../context/DrawerContext";
import { useNotifications } from "../../context/NotificationsContext";
import { dashboardService } from "../../services/dashboardService";

import ProfileAvatar from "../../components/ProfileAvatar";
import StatsCard from "../../components/StatsCard";
import ProgressBar from "../../components/ProgressBar";
import TaskCard from "../../components/TaskCard";
import LoadingScreen from "../../components/LoadingScreen";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import { colors, shadows } from "../../theme/colors";
import {
  canManageProjects,
  getId,
  isAdmin,
} from "../../utils/permissions";

export default function DashboardScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, authenticatedRequest } = useAuth();
  const { openDrawer, setActiveRoute } = useDrawer();
  const { unreadCount, setUnreadCount } = useNotifications();

  const api = useMemo(
    () => dashboardService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const res = await api.getDashboard();
        setData(res);
        if (typeof res?.stats?.unreadNotifications === "number") {
          setUnreadCount(res.stats.unreadNotifications);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [api, setUnreadCount]
  );

  useFocusEffect(
    useCallback(() => {
      setActiveRoute("Home");
      loadDashboard(false);
    }, [loadDashboard, setActiveRoute])
  );

  const stats = data?.stats || {};
  const projectProgress = data?.projectProgress || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];
  const myTasks = data?.myTasks || [];
  const canManage = canManageProjects(user);

  return (
    <View style={styles.root}>
      {/* Purple Gradient Dashboard Header */}
      <LinearGradient
        colors={colors.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 14) + 10 },
        ]}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={openDrawer}
            style={styles.menuBtn}
            activeOpacity={0.75}
          >
            <Ionicons name="menu" size={24} color={colors.white} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.profileBlock}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Profile")}
          >
            <ProfileAvatar
              name={user?.name}
              size={44}
              bgColor="rgba(255,255,255,0.22)"
              borderColor="rgba(255,255,255,0.65)"
            />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.greeting}>Welcome back,</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name || "User"}
              </Text>
              <View style={styles.roleChip}>
                <Text style={styles.roleText}>
                  {user?.role?.toUpperCase() || "MEMBER"}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => navigation.navigate("Notifications")}
            activeOpacity={0.75}
          >
            <Ionicons
              name="notifications-outline"
              size={22}
              color={colors.white}
            />
            {unreadCount > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {loading && !data ? (
        <LoadingScreen message="Loading dashboard..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadDashboard(true)}
              colors={[colors.primary]}
            />
          }
        >
          <ErrorState message={error} onRetry={() => loadDashboard(false)} />

          {/* 2-Column Statistics Grid */}
          <View style={styles.statsGrid}>
            <StatsCard
              label="Total Projects"
              value={stats.totalProjects ?? 0}
              icon="folder-open"
              iconColor="#6C20D8"
              iconBg="#F2EBFF"
              onPress={() => navigation.navigate("Projects")}
            />
            <StatsCard
              label="Total Tasks"
              value={stats.totalTasks ?? 0}
              icon="checkbox"
              iconColor="#0284C7"
              iconBg="#E0F2FE"
              onPress={() => navigation.navigate("Tasks")}
            />
            <StatsCard
              label="In Progress"
              value={stats.inProgressTasks ?? 0}
              icon="hourglass"
              iconColor="#EA580C"
              iconBg="#FFF7ED"
              onPress={() => navigation.navigate("Tasks")}
            />
            <StatsCard
              label="Completed"
              value={stats.completedTasks ?? 0}
              icon="checkmark-done-circle"
              iconColor="#16A34A"
              iconBg="#DCFCE7"
              onPress={() => navigation.navigate("Tasks")}
            />
          </View>

          {/* Overall Task Progress Card */}
          <View style={[styles.card, shadows.card]}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.cardTitle}>Task Progress</Text>
                <Text style={styles.cardSub}>
                  {stats.completedTasks ?? 0} of {stats.totalTasks ?? 0} tasks
                  completed
                </Text>
              </View>
              <Text style={styles.bigPercent}>
                {stats.completionRate ?? 0}%
              </Text>
            </View>
            <ProgressBar
              progress={stats.completionRate ?? 0}
              height={10}
              style={{ marginTop: 14 }}
            />
            <View style={styles.miniMetaRow}>
              <Text style={styles.miniMeta}>
                Assigned to me: {stats.assignedTasks ?? 0}
              </Text>
              <Text
                style={[
                  styles.miniMeta,
                  (stats.overdueTasks ?? 0) > 0 && {
                    color: colors.danger,
                    fontWeight: "700",
                  },
                ]}
              >
                Overdue: {stats.overdueTasks ?? 0}
              </Text>
            </View>
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickGrid}>
            {canManage ? (
              <TouchableOpacity
                style={[styles.quickTile, shadows.soft]}
                onPress={() => navigation.navigate("ProjectForm")}
              >
                <View
                  style={[styles.quickIcon, { backgroundColor: "#F2EBFF" }]}
                >
                  <Ionicons name="add-circle" size={20} color={colors.primary} />
                </View>
                <Text style={styles.quickLabel}>New Project</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[styles.quickTile, shadows.soft]}
              onPress={() => navigation.navigate("Tasks")}
            >
              <View style={[styles.quickIcon, { backgroundColor: "#E0F2FE" }]}>
                <Ionicons name="list" size={20} color="#0284C7" />
              </View>
              <Text style={styles.quickLabel}>My Tasks</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickTile, shadows.soft]}
              onPress={() => navigation.navigate("Activity")}
            >
              <View style={[styles.quickIcon, { backgroundColor: "#FFF7ED" }]}>
                <Ionicons name="time" size={20} color="#EA580C" />
              </View>
              <Text style={styles.quickLabel}>Activity</Text>
            </TouchableOpacity>

            {isAdmin(user) ? (
              <TouchableOpacity
                style={[styles.quickTile, shadows.soft]}
                onPress={() => navigation.navigate("AdminUsers")}
              >
                <View
                  style={[styles.quickIcon, { backgroundColor: "#FFE4E6" }]}
                >
                  <Ionicons name="shield-checkmark" size={20} color="#E11D48" />
                </View>
                <Text style={styles.quickLabel}>Users</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Recent Projects */}
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Recent Projects</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Projects")}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          {projectProgress.length === 0 ? (
            <EmptyState
              icon="folder-open-outline"
              title="No projects yet"
              subtitle={
                canManage
                  ? "Create your first project to organize tasks and team members."
                  : "Projects assigned to you will appear here."
              }
            />
          ) : (
            projectProgress.slice(0, 4).map((proj) => (
              <TouchableOpacity
                key={String(proj.projectId)}
                style={[styles.projectRowCard, shadows.soft]}
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate("ProjectDetails", {
                    projectId: String(proj.projectId),
                    projectName: proj.name,
                  })
                }
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.projectName} numberOfLines={1}>
                    {proj.name}
                  </Text>
                  <Text style={styles.projectPct}>{proj.progressPercent}%</Text>
                </View>
                <ProgressBar
                  progress={proj.progressPercent}
                  height={7}
                  style={{ marginTop: 10 }}
                />
                <Text style={styles.projectMeta}>
                  {proj.completedTasks}/{proj.totalTasks} completed
                  {proj.overdueTasks > 0 ? ` · ${proj.overdueTasks} overdue` : ""}
                </Text>
              </TouchableOpacity>
            ))
          )}

          {/* Upcoming Deadlines */}
          {upcomingDeadlines.length > 0 ? (
            <>
              <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
              {upcomingDeadlines.slice(0, 3).map((task) => (
                <TaskCard
                  key={getId(task)}
                  task={task}
                  showProjectName
                  onPress={() =>
                    navigation.navigate("TaskDetails", {
                      taskId: getId(task),
                    })
                  }
                />
              ))}
            </>
          ) : null}

          {/* My Tasks */}
          {myTasks.length > 0 ? (
            <>
              <View style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>My Tasks</Text>
                <TouchableOpacity onPress={() => navigation.navigate("Tasks")}>
                  <Text style={styles.seeAll}>View All</Text>
                </TouchableOpacity>
              </View>
              {myTasks.slice(0, 3).map((task) => (
                <TaskCard
                  key={`my-${getId(task)}`}
                  task={task}
                  showProjectName
                  onPress={() =>
                    navigation.navigate("TaskDetails", {
                      taskId: getId(task),
                    })
                  }
                />
              ))}
            </>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  profileBlock: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  greeting: {
    fontSize: 12,
    color: "rgba(255,255,255,0.82)",
  },
  userName: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.white,
  },
  roleChip: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  roleText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  bellBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
  },
  bellBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: "800",
  },
  body: {
    padding: 18,
    paddingBottom: 32,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  cardSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
  },
  bigPercent: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.primary,
  },
  miniMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  miniMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 12,
    marginTop: 4,
  },
  seeAll: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 10,
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 18,
  },
  quickTile: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  quickIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  projectRowCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  projectName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  projectPct: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.primary,
  },
  projectMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 8,
  },
});
