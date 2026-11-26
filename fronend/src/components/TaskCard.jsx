import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import StatusBadge from "./StatusBadge";
import PriorityBadge from "./PriorityBadge";
import ProfileAvatar from "./ProfileAvatar";
import { colors, shadows } from "../theme/colors";
import { formatShortDate, isOverdue } from "../utils/formatters";

export default function TaskCard({
  task,
  onPress,
  onQuickStatusPress,
  showProjectName = false,
  compact = false,
  style,
}) {
  const overdue = isOverdue(task);

  return (
    <TouchableOpacity
      activeOpacity={0.86}
      onPress={onPress}
      style={[styles.card, shadows.soft, compact && styles.compactCard, style]}
    >
      <View style={styles.topRow}>
        <PriorityBadge priority={task?.priority} />
        {!compact ? <StatusBadge status={task?.status} /> : null}
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {task?.title}
      </Text>

      {!compact && task?.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {task.description}
        </Text>
      ) : null}

      {showProjectName && task?.project?.name ? (
        <View style={styles.projectRow}>
          <Ionicons name="folder-outline" size={13} color={colors.primary} />
          <Text style={styles.projectText} numberOfLines={1}>
            {task.project.name}
          </Text>
        </View>
      ) : null}

      {Array.isArray(task?.labels) && task.labels.length > 0 ? (
        <View style={styles.labelsRow}>
          {task.labels.slice(0, 3).map((label) => (
            <View key={label} style={styles.labelChip}>
              <Text style={styles.labelText}>#{label}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.footer}>
        <View style={styles.dateRow}>
          <Ionicons
            name="calendar-outline"
            size={14}
            color={overdue ? colors.danger : colors.textSecondary}
          />
          <Text style={[styles.dateText, overdue && styles.overdueText]}>
            {formatShortDate(task?.dueDate)}
          </Text>
        </View>

        <View style={styles.rightFooter}>
          {onQuickStatusPress ? (
            <TouchableOpacity
              onPress={onQuickStatusPress}
              style={styles.moveBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name="arrow-forward-circle"
                size={22}
                color={colors.primary}
              />
            </TouchableOpacity>
          ) : null}

          {task?.assignee ? (
            <ProfileAvatar name={task.assignee.name} size={28} />
          ) : (
            <View style={styles.unassignedDot}>
              <Ionicons name="person-outline" size={13} color={colors.textMuted} />
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactCard: {
    padding: 13,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
    lineHeight: 21,
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 5,
    lineHeight: 18,
  },
  projectRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 8,
  },
  projectText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
  },
  labelsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 9,
  },
  labelChip: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  labelText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.primary,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  dateText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  overdueText: {
    color: colors.danger,
    fontWeight: "700",
  },
  rightFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  moveBtn: {
    padding: 2,
  },
  unassignedDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
