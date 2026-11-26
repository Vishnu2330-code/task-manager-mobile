import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors } from "../theme/colors";
import { getInitials } from "../utils/formatters";

const PALETTE = [
  "#6C20D8",
  "#2563EB",
  "#0D9488",
  "#D97706",
  "#E11D48",
  "#7C3AED",
];

function pickColor(name = "") {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return PALETTE[sum % PALETTE.length];
}

export default function ProfileAvatar({
  name = "User",
  size = 40,
  bgColor,
  borderColor,
  style,
}) {
  const bg = bgColor || pickColor(name);
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderWidth: borderColor ? 2 : 0,
          borderColor: borderColor || "transparent",
        },
        style,
      ]}
    >
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.38) }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: colors.white,
    fontWeight: "700",
  },
});
