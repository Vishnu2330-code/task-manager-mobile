import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { commentService } from "../../services/commentService";

import GradientHeader from "../../components/GradientHeader";
import ProfileAvatar from "../../components/ProfileAvatar";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import ConfirmationModal from "../../components/ConfirmationModal";
import { colors, shadows } from "../../theme/colors";
import { formatRelativeTime } from "../../utils/formatters";
import { getId } from "../../utils/permissions";

export default function CommentsScreen({ navigation, route }) {
  const { taskId, taskTitle } = route.params;
  const { user, authenticatedRequest } = useAuth();

  const api = useMemo(
    () => commentService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inputText, setInputText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currentUserId = getId(user);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getComments(taskId);
      setComments(data.comments);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, taskId]);

  useFocusEffect(
    useCallback(() => {
      loadComments();
    }, [loadComments])
  );

  const handleSubmit = async () => {
    const clean = inputText.trim();
    if (!clean) return;
    setSubmitting(true);
    try {
      if (editing) {
        await api.updateComment(getId(editing), clean);
        setEditing(null);
      } else {
        await api.addComment(taskId, {
          content: clean,
          parentComment: replyTo ? getId(replyTo) : null,
        });
        setReplyTo(null);
      }
      setInputText("");
      await loadComments();
    } catch (err) {
      Alert.alert("Error", err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteComment(getId(deleteTarget));
      setDeleteTarget(null);
      await loadComments();
    } catch (err) {
      Alert.alert("Delete Failed", err.message);
    } finally {
      setDeleting(false);
    }
  };

  const renderBubble = (comment, isReply = false) => {
    const isAuthor = getId(comment.author) === currentUserId;
    const canDelete = isAuthor || user?.role === "admin";

    return (
      <View
        key={getId(comment)}
        style={[
          styles.commentCard,
          shadows.soft,
          isReply && styles.replyCard,
        ]}
      >
        <View style={styles.commentRow}>
          <ProfileAvatar name={comment.author?.name} size={isReply ? 28 : 34} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <View style={styles.headerRow}>
              <Text style={styles.authorName}>
                {comment.author?.name || "User"}
              </Text>
              <Text style={styles.time}>
                {formatRelativeTime(comment.createdAt)}
                {comment.editedAt ? " · edited" : ""}
              </Text>
            </View>
            <Text style={styles.bodyText}>{comment.content}</Text>

            <View style={styles.actions}>
              {!isReply ? (
                <TouchableOpacity
                  onPress={() => {
                    setEditing(null);
                    setReplyTo(comment);
                  }}
                >
                  <Text style={styles.actionText}>Reply</Text>
                </TouchableOpacity>
              ) : null}

              {isAuthor ? (
                <TouchableOpacity
                  onPress={() => {
                    setReplyTo(null);
                    setEditing(comment);
                    setInputText(comment.content || "");
                  }}
                >
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
              ) : null}

              {canDelete ? (
                <TouchableOpacity onPress={() => setDeleteTarget(comment)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Comments"
        subtitle={taskTitle || "Threaded task discussion"}
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.body}>
          <ErrorState message={error} onRetry={loadComments} />

          <FlatList
            data={comments}
            keyExtractor={(item) => getId(item)}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={loadComments}
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={
              !loading ? (
                <EmptyState
                  icon="chatbubbles-outline"
                  title="No comments yet"
                  subtitle="Share updates or ask questions below."
                />
              ) : null
            }
            renderItem={({ item }) => (
              <View style={{ marginBottom: 12 }}>
                {renderBubble(item, false)}
                {(item.replies || []).map((r) => renderBubble(r, true))}
              </View>
            )}
          />

          {replyTo || editing ? (
            <View style={styles.banner}>
              <Text style={styles.bannerText}>
                {editing
                  ? "Editing comment"
                  : `Replying to ${replyTo?.author?.name || "comment"}`}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setReplyTo(null);
                  setEditing(null);
                  setInputText("");
                }}
              >
                <Ionicons name="close-circle" size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ) : null}

          <View style={styles.composer}>
            <TextInput
              style={styles.input}
              placeholder={
                editing
                  ? "Update comment..."
                  : replyTo
                  ? "Write a reply..."
                  : "Write a comment..."
              }
              placeholderTextColor={colors.textMuted}
              value={inputText}
              onChangeText={setInputText}
              multiline
            />
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Ionicons name="send" size={18} color={colors.white} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ConfirmationModal
        visible={Boolean(deleteTarget)}
        title="Delete Comment"
        message="Delete this comment permanently?"
        confirmText="Delete"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  body: { flex: 1, padding: 16 },
  commentCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  replyCard: {
    marginLeft: 26,
    marginTop: 8,
    backgroundColor: colors.primaryLight,
    borderColor: colors.primarySoft,
  },
  commentRow: { flexDirection: "row", alignItems: "flex-start" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  authorName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  time: { fontSize: 11, color: colors.textMuted },
  bodyText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 20,
  },
  actions: {
    flexDirection: "row",
    gap: 16,
    marginTop: 8,
  },
  actionText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  deleteText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.danger,
  },
  banner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 8,
  },
  bannerText: {
    color: colors.primaryDark,
    fontWeight: "600",
    fontSize: 12,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    paddingTop: 6,
  },
  input: {
    flex: 1,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    maxHeight: 100,
    color: colors.textPrimary,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
