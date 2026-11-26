import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "../theme/colors";
import { formatRelativeTime } from "../utils/formatters";

const TYPE_STYLE = {
  task_assigned: {
    icon: "person-add",
    color: "#6C20D8",
    bg: "#F2EBFF",
  },
  task_reassigned: {
    icon: "swap-horizontal",
    color: "#2563EB",
    bg: "#DBEAFE",
  },
  task_status_changed: {
    icon: "checkmark-done-circle",
    color: "#16A34A",
    bg: "#DCFCE7",
  },
  comment_added: {
    icon: "chatbubble-ellipses",
    color: "#EA580C",
    bg: "#FFF7ED",
  },
  comment_reply: {
    icon: "chatbubbles",
    color: "#EA580C",
    bg: "#FFF7ED",
  },
  project_member_added: {
    icon: "folder-open",
    color: "#0284C7",
    bg: "#E0F2FE",
  },
};

export default function NotificationCard({ item, onPress }) {
  const styleMeta = TYPE_STYLE[item?.type] || {
    icon: "notifications",
    color: colors.primary,
    bg: colors.primaryLight,
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.card,
        shadows.soft,
        !item?.read && styles.unreadCard,
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: styleMeta.bg }]}>
        <Ionicons name={styleMeta.icon} size={20} color={styleMeta.color} />
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.title} numberOfLines={1}>
            {item?.title}
          </Text>
          {!item?.read ? <View style={styles.unreadDot} /> : null}
        </View>

        <Text style={styles.message} numberOfLines={2}>
          {item?.message}
        </Text>

        <Text style={styles.time}>
          {formatRelativeTime(item?.createdAt)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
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
  unreadCard: {
    backgroundColor: "#FAF7FF",
    borderColor: "#D8C5FF",
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.primary,
  },
  message: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
    fontWeight: "500",
  },
});
