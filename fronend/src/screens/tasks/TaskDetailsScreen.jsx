import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { taskService } from "../../services/taskService";
import { commentService } from "../../services/commentService";
import { activityService } from "../../services/activityService";

import GradientHeader from "../../components/GradientHeader";
import StatusBadge from "../../components/StatusBadge";
import PriorityBadge from "../../components/PriorityBadge";
import ProfileAvatar from "../../components/ProfileAvatar";
import LoadingScreen from "../../components/LoadingScreen";
import ErrorState from "../../components/ErrorState";
import ConfirmationModal from "../../components/ConfirmationModal";
import {
  colors,
  PRIORITY_META,
  shadows,
  STATUS_META,
} from "../../theme/colors";
import {
  formatDate,
  formatDateTime,
  formatRelativeTime,
  isOverdue,
} from "../../utils/formatters";
import {
  canManageTasks,
  canUpdateTaskStatus,
  getId,
} from "../../utils/permissions";

const STATUS_OPTIONS = ["todo", "in_progress", "done"];
const PRIORITY_OPTIONS = ["low", "med", "high"];

export default function TaskDetailsScreen({ navigation, route }) {
  const { taskId } = route.params;
  const { user, authenticatedRequest } = useAuth();

  const tasksApi = useMemo(
    () => taskService(authenticatedRequest),
    [authenticatedRequest]
  );
  const commentsApi = useMemo(
    () => commentService(authenticatedRequest),
    [authenticatedRequest]
  );
  const activityApi = useMemo(
    () => activityService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [pickerType, setPickerType] = useState(null); // "status" | "priority"
  const [updatingField, setUpdatingField] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const [taskData, commentData, actData] = await Promise.all([
          tasksApi.getTask(taskId),
          commentsApi.getComments(taskId).catch(() => ({ comments: [] })),
          activityApi.getTaskActivity(taskId, { limit: 8 }).catch(() => ({ logs: [] })),
        ]);
        setTask(taskData);
        setComments(commentData.comments || []);
        setActivities(actData.logs || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tasksApi, commentsApi, activityApi, taskId]
  );

  useFocusEffect(
    useCallback(() => {
      loadAll(false);
    }, [loadAll])
  );

  const canManage = canManageTasks(user);
  const allowStatus = task ? canUpdateTaskStatus(user, task) : false;

  const handleFieldUpdate = async (patch) => {
    setPickerType(null);
    setUpdatingField(true);
    try {
      const updated = await tasksApi.updateTask(taskId, patch);
      setTask((prev) => ({ ...prev, ...updated }));
      const actData = await activityApi
        .getTaskActivity(taskId, { limit: 8 })
        .catch(() => null);
      if (actData?.logs) setActivities(actData.logs);
    } catch (err) {
      Alert.alert("Update Failed", err.message);
    } finally {
      setUpdatingField(false);
    }
  };

  const handleAddComment = async () => {
    const clean = commentText.trim();
    if (!clean) return;
    setPostingComment(true);
    try {
      await commentsApi.addComment(taskId, { content: clean });
      setCommentText("");
      await loadAll(true);
    } catch (err) {
      Alert.alert("Comment Failed", err.message);
    } finally {
      setPostingComment(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await tasksApi.deleteTask(taskId);
      setDeleteVisible(false);
      navigation.goBack();
    } catch (err) {
      Alert.alert("Delete Failed", err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Task Details"
        subtitle={task?.project?.name || ""}
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightComponent={
          canManage && task ? (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TouchableOpacity
                style={styles.headerAction}
                onPress={() =>
                  navigation.navigate("TaskForm", {
                    projectId: getId(task.project),
                    projectName: task.project?.name,
                    task,
                  })
                }
              >
                <Ionicons name="create-outline" size={20} color={colors.white} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerAction}
                onPress={() => setDeleteVisible(true)}
              >
                <Ionicons name="trash-outline" size={20} color={colors.white} />
              </TouchableOpacity>
            </View>
          ) : null
        }
      />

      {loading && !task ? (
        <LoadingScreen message="Loading task details..." />
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadAll(true)}
                colors={[colors.primary]}
              />
            }
          >
            <ErrorState message={error} onRetry={() => loadAll(false)} />

            {task ? (
              <>
                {/* Main Task Header Card */}
                <View style={[styles.card, shadows.card]}>
                  <View style={styles.topRow}>
                    <Text style={styles.title}>{task.title}</Text>
                    {isOverdue(task) ? (
                      <View style={styles.overduePill}>
                        <Text style={styles.overdueText}>OVERDUE</Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.description}>
                    {task.description || "No description provided."}
                  </Text>

                  {/* Dropdown Row: Status & Priority */}
                  <View style={styles.dropdownRow}>
                    <TouchableOpacity
                      style={[
                        styles.dropdownBox,
                        !allowStatus && styles.dropdownDisabled,
                      ]}
                      disabled={!allowStatus || updatingField}
                      onPress={() => setPickerType("status")}
                    >
                      <Text style={styles.dropdownLabel}>Status</Text>
                      <View style={styles.dropdownValueRow}>
                        <StatusBadge status={task.status} />
                        {allowStatus ? (
                          <Ionicons
                            name="chevron-down"
                            size={16}
                            color={colors.textSecondary}
                          />
                        ) : null}
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.dropdownBox,
                        !canManage && styles.dropdownDisabled,
                      ]}
                      disabled={!canManage || updatingField}
                      onPress={() => setPickerType("priority")}
                    >
                      <Text style={styles.dropdownLabel}>Priority</Text>
                      <View style={styles.dropdownValueRow}>
                        <PriorityBadge priority={task.priority} />
                        {canManage ? (
                          <Ionicons
                            name="chevron-down"
                            size={16}
                            color={colors.textSecondary}
                          />
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Metadata Card */}
                <View style={[styles.card, shadows.soft]}>
                  <View style={styles.metaRow}>
                    <View style={styles.metaIcon}>
                      <Ionicons
                        name="person-outline"
                        size={18}
                        color={colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.metaLabel}>Assignee</Text>
                      <View style={styles.assigneeRow}>
                        {task.assignee ? (
                          <>
                            <ProfileAvatar name={task.assignee.name} size={24} />
                            <Text style={styles.metaVal}>
                              {task.assignee.name}
                            </Text>
                          </>
                        ) : (
                          <Text style={styles.metaMuted}>Unassigned</Text>
                        )}
                      </View>
                    </View>
                    {canManage ? (
                      <TouchableOpacity
                        style={styles.changeBtn}
                        onPress={() =>
                          navigation.navigate("AssignTask", {
                            taskId: getId(task),
                            projectId: getId(task.project),
                            currentAssigneeId: getId(task.assignee),
                            taskTitle: task.title,
                          })
                        }
                      >
                        <Text style={styles.changeBtnText}>Change</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.metaRow}>
                    <View style={styles.metaIcon}>
                      <Ionicons
                        name="calendar-outline"
                        size={18}
                        color={colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.metaLabel}>Due Date</Text>
                      <Text style={styles.metaVal}>
                        {formatDate(task.dueDate)}
                      </Text>
                    </View>
                  </View>

                  {Array.isArray(task.labels) && task.labels.length > 0 ? (
                    <>
                      <View style={styles.divider} />
                      <View style={styles.metaRow}>
                        <View style={styles.metaIcon}>
                          <Ionicons
                            name="pricetag-outline"
                            size={18}
                            color={colors.primary}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.metaLabel}>Labels</Text>
                          <View style={styles.labelsWrap}>
                            {task.labels.map((lbl) => (
                              <View key={lbl} style={styles.labelChip}>
                                <Text style={styles.labelChipText}>#{lbl}</Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      </View>
                    </>
                  ) : null}
                </View>

                {/* Comments Card */}
                <View style={[styles.card, shadows.soft]}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                      Comments ({comments.length})
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        navigation.navigate("Comments", {
                          taskId: getId(task),
                          taskTitle: task.title,
                        })
                      }
                    >
                      <Text style={styles.linkText}>Open Threads</Text>
                    </TouchableOpacity>
                  </View>

                  {comments.length === 0 ? (
                    <Text style={styles.emptySmall}>
                      No comments yet. Add the first update below.
                    </Text>
                  ) : (
                    comments.slice(0, 4).map((c) => (
                      <View key={getId(c)} style={styles.commentItem}>
                        <ProfileAvatar name={c.author?.name} size={30} />
                        <View style={styles.commentBubble}>
                          <View style={styles.commentTop}>
                            <Text style={styles.commentAuthor}>
                              {c.author?.name || "User"}
                            </Text>
                            <Text style={styles.commentTime}>
                              {formatRelativeTime(c.createdAt)}
                            </Text>
                          </View>
                          <Text style={styles.commentBody}>{c.content}</Text>
                          {c.replies?.length > 0 ? (
                            <Text style={styles.replyCount}>
                              {c.replies.length}{" "}
                              {c.replies.length === 1 ? "reply" : "replies"}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    ))
                  )}

                  {/* Add Comment Inline Field */}
                  <View style={styles.commentComposer}>
                    <TextInput
                      style={styles.commentInput}
                      placeholder="Add a comment..."
                      placeholderTextColor={colors.textMuted}
                      value={commentText}
                      onChangeText={setCommentText}
                    />
                    <TouchableOpacity
                      style={styles.sendBtn}
                      onPress={handleAddComment}
                      disabled={postingComment}
                    >
                      {postingComment ? (
                        <ActivityIndicator color={colors.white} size="small" />
                      ) : (
                        <Ionicons name="send" size={16} color={colors.white} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Task Activity History */}
                <View style={[styles.card, shadows.soft]}>
                  <Text style={styles.sectionTitle}>Activity History</Text>
                  {activities.length === 0 ? (
                    <Text style={styles.emptySmall}>
                      No activity logged for this task yet.
                    </Text>
                  ) : (
                    activities.map((log, idx) => (
                      <View
                        key={getId(log)}
                        style={[
                          styles.activityRow,
                          idx < activities.length - 1 && styles.activityBorder,
                        ]}
                      >
                        <View style={styles.activityDot} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.activitySummary}>
                            {log.summary}
                          </Text>
                          <Text style={styles.activityTime}>
                            {formatDateTime(log.createdAt)}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Status / Priority Picker Modal */}
      <Modal
        visible={Boolean(pickerType)}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerType(null)}
      >
        <TouchableOpacity
          style={styles.pickerBackdrop}
          activeOpacity={1}
          onPress={() => setPickerType(null)}
        >
          <View style={[styles.pickerCard, shadows.card]}>
            <Text style={styles.pickerTitle}>
              {pickerType === "status" ? "Update Status" : "Update Priority"}
            </Text>

            {pickerType === "status"
              ? STATUS_OPTIONS.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={styles.pickerOption}
                    onPress={() => handleFieldUpdate({ status: st })}
                  >
                    <StatusBadge status={st} />
                    {task?.status === st ? (
                      <Ionicons
                        name="checkmark"
                        size={20}
                        color={colors.primary}
                      />
                    ) : null}
                  </TouchableOpacity>
                ))
              : PRIORITY_OPTIONS.map((pr) => (
                  <TouchableOpacity
                    key={pr}
                    style={styles.pickerOption}
                    onPress={() => handleFieldUpdate({ priority: pr })}
                  >
                    <PriorityBadge priority={pr} />
                    {task?.priority === pr ? (
                      <Ionicons
                        name="checkmark"
                        size={20}
                        color={colors.primary}
                      />
                    ) : null}
                  </TouchableOpacity>
                ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <ConfirmationModal
        visible={deleteVisible}
        title="Delete Task"
        message={`Are you sure you want to delete "${task?.title}"?`}
        confirmText="Delete"
        destructive
        loading={deleting}
        onCancel={() => setDeleteVisible(false)}
        onConfirm={handleDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  headerAction: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    padding: 18,
    paddingBottom: 34,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.textPrimary,
    flex: 1,
  },
  overduePill: {
    backgroundColor: colors.dangerLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  overdueText: {
    color: colors.danger,
    fontSize: 10,
    fontWeight: "800",
  },
  description: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 10,
    lineHeight: 21,
  },
  dropdownRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  dropdownBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dropdownDisabled: {
    opacity: 0.85,
  },
  dropdownLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  dropdownValueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  metaLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  metaVal: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: "700",
    marginTop: 2,
  },
  metaMuted: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 2,
  },
  assigneeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 3,
  },
  changeBtn: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  changeBtnText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  labelsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  labelChip: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  labelChipText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 8,
  },
  linkText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 8,
  },
  emptySmall: {
    color: colors.textMuted,
    fontSize: 13,
    marginBottom: 12,
  },
  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  commentBubble: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 12,
  },
  commentTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  commentTime: {
    fontSize: 11,
    color: colors.textMuted,
  },
  commentBody: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  replyCount: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
    marginTop: 6,
  },
  commentComposer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  commentInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 10,
    gap: 10,
  },
  activityBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  activitySummary: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 19,
  },
  activityTime: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 3,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(21,21,47,0.45)",
    justifyContent: "center",
    padding: 28,
  },
  pickerCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 18,
  },
  pickerTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 14,
  },
  pickerOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
