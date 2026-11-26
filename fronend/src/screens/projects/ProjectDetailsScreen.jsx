import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Dimensions,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useProjects } from "../../context/ProjectsContext";
import { taskService } from "../../services/taskService";

import GradientHeader from "../../components/GradientHeader";
import TaskCard from "../../components/TaskCard";
import ProgressBar from "../../components/ProgressBar";
import ProfileAvatar from "../../components/ProfileAvatar";
import LoadingScreen from "../../components/LoadingScreen";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import ConfirmationModal from "../../components/ConfirmationModal";
import { colors, shadows, STATUS_META } from "../../theme/colors";
import {
  canEditProject,
  canDeleteProject,
  canManageTasks,
  canUpdateTaskStatus,
  getId,
} from "../../utils/permissions";

const COLUMN_WIDTH = Math.min(310, Math.round(Dimensions.get("window").width * 0.82));
const COLUMNS = [
  { key: "todo", title: "To Do", dot: "#0284C7", tint: "#E0F2FE" },
  { key: "in_progress", title: "In Progress", dot: "#EA580C", tint: "#FFF7ED" },
  { key: "done", title: "Done", dot: "#16A34A", tint: "#DCFCE7" },
];
const STATUS_ORDER = ["todo", "in_progress", "done"];

export default function ProjectDetailsScreen({ navigation, route }) {
  const { projectId, projectName } = route.params;
  const { user, authenticatedRequest } = useAuth();
  const { projectApi, reloadProjects } = useProjects();

  const tasksApi = useMemo(
    () => taskService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [activeTab, setActiveTab] = useState("board"); // "board" | "list" | "details"
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const [projData, taskRes] = await Promise.all([
          projectApi.getProject(projectId),
          tasksApi.getTasks(projectId, { page: 1, limit: 50 }),
        ]);
        setProject(projData);
        setTasks(taskRes.tasks || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [projectApi, tasksApi, projectId]
  );

  useFocusEffect(
    useCallback(() => {
      loadAll(false);
    }, [loadAll])
  );

  const advanceStatus = async (task) => {
    if (!canUpdateTaskStatus(user, task)) return;
    const nextStatus =
      STATUS_ORDER[(STATUS_ORDER.indexOf(task.status) + 1) % STATUS_ORDER.length];
    try {
      await tasksApi.updateTask(getId(task), { status: nextStatus });
      await loadAll(true);
    } catch (err) {
      Alert.alert("Status Update Failed", err.message);
    }
  };

  const handleDeleteProject = async () => {
    setDeleting(true);
    try {
      await projectApi.deleteProject(projectId);
      setDeleteVisible(false);
      await reloadProjects().catch(() => {});
      navigation.goBack();
    } catch (err) {
      Alert.alert("Delete Failed", err.message);
    } finally {
      setDeleting(false);
    }
  };

  const canAddTask = canManageTasks(user);
  const summary = project?.taskSummary || {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "todo").length,
    in_progress: tasks.filter((t) => t.status === "in_progress").length,
    done: tasks.filter((t) => t.status === "done").length,
    overdue: 0,
    progressPercent: 0,
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title={project?.name || projectName || "Project Board"}
        subtitle={`${summary.done}/${summary.total} tasks completed`}
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightComponent={
          canAddTask ? (
            <TouchableOpacity
              style={styles.addTaskBtn}
              onPress={() =>
                navigation.navigate("TaskForm", {
                  projectId,
                  projectName: project?.name || projectName,
                })
              }
            >
              <Ionicons name="add" size={18} color={colors.primary} />
              <Text style={styles.addTaskText}>Add Task</Text>
            </TouchableOpacity>
          ) : null
        }
      >
        {/* 3-Tab Segmented Switcher: Board | List | Details */}
        <View style={styles.tabsRow}>
          {[
            { key: "board", label: "Board", icon: "albums-outline" },
            { key: "list", label: "List", icon: "list-outline" },
            { key: "details", label: "Details", icon: "information-circle-outline" },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? colors.primary : "rgba(255,255,255,0.85)"}
                />
                <Text style={active ? styles.tabTextActive : styles.tabText}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </GradientHeader>

      {loading && !project ? (
        <LoadingScreen message="Loading project board..." />
      ) : (
        <View style={styles.flex}>
          <View style={{ paddingHorizontal: 16, paddingTop: 10 }}>
            <ErrorState message={error} onRetry={() => loadAll(false)} />
          </View>

          {activeTab === "board" ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={COLUMN_WIDTH + 14}
              decelerationRate="fast"
              contentContainerStyle={styles.boardContainer}
            >
              {COLUMNS.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col.key);
                return (
                  <View key={col.key} style={styles.column}>
                    <View style={styles.colHeader}>
                      <View style={styles.colTitleRow}>
                        <View
                          style={[styles.colDot, { backgroundColor: col.dot }]}
                        />
                        <Text style={styles.colTitle}>{col.title}</Text>
                      </View>
                      <View
                        style={[styles.colCountPill, { backgroundColor: col.tint }]}
                      >
                        <Text style={[styles.colCountText, { color: col.dot }]}>
                          {colTasks.length}
                        </Text>
                      </View>
                    </View>

                    <ScrollView
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={{ paddingBottom: 24 }}
                      refreshControl={
                        <RefreshControl
                          refreshing={refreshing}
                          onRefresh={() => loadAll(true)}
                          colors={[colors.primary]}
                        />
                      }
                    >
                      {colTasks.length === 0 ? (
                        <View style={styles.emptyCol}>
                          <Text style={styles.emptyColText}>
                            No {col.title.toLowerCase()} tasks
                          </Text>
                        </View>
                      ) : (
                        colTasks.map((task) => (
                          <TaskCard
                            key={getId(task)}
                            task={task}
                            compact
                            onPress={() =>
                              navigation.navigate("TaskDetails", {
                                taskId: getId(task),
                              })
                            }
                            onQuickStatusPress={
                              canUpdateTaskStatus(user, task)
                                ? () => advanceStatus(task)
                                : null
                            }
                          />
                        ))
                      )}
                    </ScrollView>
                  </View>
                );
              })}
            </ScrollView>
          ) : null}

          {activeTab === "list" ? (
            <FlatList
              data={tasks}
              keyExtractor={(item) => getId(item)}
              contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadAll(true)}
                  colors={[colors.primary]}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon="checkbox-outline"
                  title="No tasks in this project"
                  subtitle={
                    canAddTask
                      ? "Tap Add Task to create the first task."
                      : "Tasks will appear here once created."
                  }
                />
              }
              renderItem={({ item }) => (
                <TaskCard
                  task={item}
                  onPress={() =>
                    navigation.navigate("TaskDetails", {
                      taskId: getId(item),
                    })
                  }
                  onQuickStatusPress={
                    canUpdateTaskStatus(user, item)
                      ? () => advanceStatus(item)
                      : null
                  }
                />
              )}
            />
          ) : null}

          {activeTab === "details" && project ? (
            <ScrollView
              contentContainerStyle={{ padding: 18, paddingBottom: 32 }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadAll(true)}
                  colors={[colors.primary]}
                />
              }
            >
              <View style={[styles.detailCard, shadows.card]}>
                <Text style={styles.detailTitle}>{project.name}</Text>
                <Text style={styles.detailDesc}>
                  {project.description || "No project description provided."}
                </Text>

                <View style={styles.progressWrap}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.metaLabel}>Completion Progress</Text>
                    <Text style={styles.pctLabel}>
                      {summary.progressPercent}%
                    </Text>
                  </View>
                  <ProgressBar
                    progress={summary.progressPercent}
                    height={9}
                    style={{ marginTop: 8 }}
                  />
                </View>

                <View style={styles.breakdownRow}>
                  {STATUS_ORDER.map((st) => (
                    <View key={st} style={styles.breakdownItem}>
                      <Text
                        style={[
                          styles.breakdownNum,
                          { color: STATUS_META[st].fg },
                        ]}
                      >
                        {summary[st] ?? 0}
                      </Text>
                      <Text style={styles.breakdownLabel}>
                        {STATUS_META[st].label}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={[styles.detailCard, shadows.soft]}>
                <Text style={styles.metaLabel}>Project Owner</Text>
                <View style={styles.ownerRow}>
                  <ProfileAvatar
                    name={project.owner?.name || "Owner"}
                    size={38}
                  />
                  <View style={{ marginLeft: 12 }}>
                    <Text style={styles.ownerName}>
                      {project.owner?.name || "Unknown"}
                    </Text>
                    <Text style={styles.ownerEmail}>
                      {project.owner?.email || ""}
                    </Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={[styles.menuRowCard, shadows.soft]}
                onPress={() =>
                  navigation.navigate("Members", {
                    projectId,
                    projectName: project.name,
                  })
                }
              >
                <View style={styles.menuIconBox}>
                  <Ionicons name="people" size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuTitle}>
                    Project Members ({project.members?.length ?? 0})
                  </Text>
                  <Text style={styles.menuSub}>
                    View team members and manage access
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.menuRowCard, shadows.soft]}
                onPress={() =>
                  navigation.navigate("ProjectActivity", {
                    projectId,
                    projectName: project.name,
                  })
                }
              >
                <View
                  style={[styles.menuIconBox, { backgroundColor: "#FFF7ED" }]}
                >
                  <Ionicons name="time" size={20} color="#EA580C" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuTitle}>Project Activity Log</Text>
                  <Text style={styles.menuSub}>
                    Complete audit trail of updates
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>

              <View style={styles.footerBtns}>
                {canEditProject(user, project) ? (
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() =>
                      navigation.navigate("ProjectForm", { project })
                    }
                  >
                    <Ionicons
                      name="create-outline"
                      size={18}
                      color={colors.primary}
                    />
                    <Text style={styles.editBtnText}>Edit Project</Text>
                  </TouchableOpacity>
                ) : null}

                {canDeleteProject(user, project) ? (
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => setDeleteVisible(true)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={colors.danger}
                    />
                    <Text style={styles.deleteBtnText}>Delete</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </ScrollView>
          ) : null}
        </View>
      )}

      <ConfirmationModal
        visible={deleteVisible}
        title="Delete Project"
        message={`Delete "${project?.name}" and all associated tasks?`}
        confirmText="Delete"
        destructive
        loading={deleting}
        onCancel={() => setDeleteVisible(false)}
        onConfirm={handleDeleteProject}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  addTaskBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  addTaskText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  tabsRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 14,
    padding: 4,
    marginTop: 16,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    borderRadius: 11,
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: colors.white,
  },
  tabText: {
    color: "rgba(255,255,255,0.9)",
    fontWeight: "600",
    fontSize: 13,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  boardContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 14,
  },
  column: {
    width: COLUMN_WIDTH,
    backgroundColor: "#EFEBF9",
    borderRadius: 20,
    padding: 12,
  },
  colHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  colTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  colDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  colTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  colCountPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  colCountText: {
    fontSize: 12,
    fontWeight: "800",
  },
  emptyCol: {
    backgroundColor: "rgba(255,255,255,0.65)",
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.inputBorder,
  },
  emptyColText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: "500",
  },
  detailCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  detailDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
  progressWrap: {
    marginTop: 16,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  pctLabel: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  breakdownItem: {
    flex: 1,
    alignItems: "center",
  },
  breakdownNum: {
    fontSize: 20,
    fontWeight: "800",
  },
  breakdownLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  ownerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  ownerName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  ownerEmail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  menuRowCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  menuSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footerBtns: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  editBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.primaryLight,
    paddingVertical: 14,
    borderRadius: 14,
  },
  editBtnText: {
    color: colors.primary,
    fontWeight: "700",
  },
  deleteBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.dangerLight,
    paddingVertical: 14,
    borderRadius: 14,
  },
  deleteBtnText: {
    color: colors.danger,
    fontWeight: "700",
  },
});
