import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { STATUS_META } from "../theme/colors";

export default function StatusBadge({ status = "todo", style }) {
  const meta = STATUS_META[status] || STATUS_META.todo;
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }, style]}>
      <View style={[styles.dot, { backgroundColor: meta.dot }]} />
      <Text style={[styles.text, { color: meta.fg }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  text: {
    fontSize: 11,
    fontWeight: "700",
  },
});
