import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ProgressBar from "./ProgressBar";
import ProfileAvatar from "./ProfileAvatar";
import { colors, shadows } from "../theme/colors";

export default function ProjectCard({
  project,
  onPress,
  onMenuPress,
  showMenu = true,
}) {
  const summary = project?.taskSummary || {
    total: 0,
    done: 0,
    in_progress: 0,
    overdue: 0,
    progressPercent: 0,
  };

  const members = Array.isArray(project?.members) ? project.members : [];
  const memberCount = members.length;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[styles.card, shadows.card]}
    >
      <View style={styles.topRow}>
        <View style={styles.iconBox}>
          <Ionicons name="folder-open" size={20} color={colors.primary} />
        </View>

        <View style={styles.titleArea}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {project?.name}
            </Text>
            {project?.archived ? (
              <View style={styles.archivedPill}>
                <Text style={styles.archivedText}>Archived</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.description} numberOfLines={2}>
            {project?.description || "No description provided"}
          </Text>
        </View>

        {showMenu && onMenuPress ? (
          <TouchableOpacity
            onPress={onMenuPress}
            style={styles.menuBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name="ellipsis-vertical"
              size={19}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.progressSection}>
        <View style={styles.progressLabels}>
          <Text style={styles.progressTitle}>Progress</Text>
          <Text style={styles.percentText}>
            {summary.progressPercent}% ({summary.done}/{summary.total})
          </Text>
        </View>
        <ProgressBar progress={summary.progressPercent} height={8} />
      </View>

      <View style={styles.footerRow}>
        <View style={styles.avatarStack}>
          {members.slice(0, 3).map((m, idx) => (
            <ProfileAvatar
              key={String(m?._id || m || idx)}
              name={m?.name || "Member"}
              size={26}
              borderColor={colors.white}
              style={{ marginLeft: idx === 0 ? 0 : -8 }}
            />
          ))}
          <Text style={styles.membersText}>
            {memberCount} {memberCount === 1 ? "member" : "members"}
          </Text>
        </View>

        {summary.overdue > 0 ? (
          <View style={styles.overduePill}>
            <Ionicons name="alert-circle" size={13} color={colors.danger} />
            <Text style={styles.overdueText}>{summary.overdue} overdue</Text>
          </View>
        ) : (
          <View style={styles.tasksPill}>
            <Ionicons name="checkbox-outline" size={13} color={colors.primary} />
            <Text style={styles.tasksText}>{summary.total} tasks</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  titleArea: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  name: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.textPrimary,
    flexShrink: 1,
  },
  archivedPill: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  archivedText: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  menuBtn: {
    padding: 4,
    marginLeft: 6,
  },
  progressSection: {
    marginTop: 14,
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  progressTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  percentText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  avatarStack: {
    flexDirection: "row",
    alignItems: "center",
  },
  membersText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "600",
    marginLeft: 8,
  },
  tasksPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tasksText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
  overduePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.dangerLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  overdueText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.danger,
  },
});
