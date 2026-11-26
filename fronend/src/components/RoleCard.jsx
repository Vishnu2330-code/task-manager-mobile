import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, shadows } from "../theme/colors";

export default function RoleCard({ roleConfig, onPress }) {
  const IconComp =
    roleConfig.iconFamily === "MaterialCommunityIcons"
      ? MaterialCommunityIcons
      : Ionicons;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.card, shadows.card]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: roleConfig.iconBg },
        ]}
      >
        <IconComp
          name={roleConfig.iconName}
          size={28}
          color={roleConfig.iconColor}
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>{roleConfig.label}</Text>
        <Text style={styles.description}>{roleConfig.description}</Text>
      </View>

      <View style={styles.chevronBox}>
        <Ionicons
          name="chevron-forward"
          size={20}
          color={colors.primary}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  chevronBox: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
});
