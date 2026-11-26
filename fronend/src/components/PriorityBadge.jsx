import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { PRIORITY_META } from "../theme/colors";

export default function PriorityBadge({ priority = "med", style }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.med;
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }, style]}>
      <Text style={[styles.text, { color: meta.fg }]}>
        {meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 11,
    fontWeight: "700",
  },
});
