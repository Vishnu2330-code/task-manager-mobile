import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "../theme/colors";

export default function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary", // "primary" | "white" | "outline" | "danger"
  icon,
  style,
}) {
  const isDisabled = disabled || loading;

  if (variant === "primary") {
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        disabled={isDisabled}
        style={[styles.wrapper, shadows.soft, isDisabled && styles.disabled, style]}
      >
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradientBtn}
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <View style={styles.content}>
              {icon ? (
                <Ionicons
                  name={icon}
                  size={18}
                  color={colors.white}
                  style={styles.icon}
                />
              ) : null}
              <Text style={styles.primaryText}>{title}</Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const variantStyle =
    variant === "white"
      ? styles.whiteBtn
      : variant === "danger"
      ? styles.dangerBtn
      : styles.outlineBtn;

  const textStyle =
    variant === "white"
      ? styles.whiteBtnText
      : variant === "danger"
      ? styles.primaryText
      : styles.outlineBtnText;

  const iconColor =
    variant === "danger" ? colors.white : colors.primary;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.solidBtn,
        variantStyle,
        shadows.soft,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={iconColor} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={iconColor}
              style={styles.icon}
            />
          ) : null}
          <Text style={textStyle}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 16,
    overflow: "hidden",
  },
  gradientBtn: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  solidBtn: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
  },
  whiteBtn: {
    backgroundColor: colors.white,
  },
  outlineBtn: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  dangerBtn: {
    backgroundColor: colors.danger,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    marginRight: 8,
  },
  primaryText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  whiteBtnText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "700",
  },
  outlineBtnText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.65,
  },
});
