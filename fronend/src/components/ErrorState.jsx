import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/colors";

export default function ErrorState({ message, onRetry }) {
  if (!message) return null;

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <Ionicons name="alert-circle" size={20} color={colors.danger} />
        <Text style={styles.text}>{message}</Text>
      </View>
      {onRetry ? (
        <TouchableOpacity onPress={onRetry} style={styles.retryBtn}>
          <Ionicons name="refresh" size={14} color={colors.white} />
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  text: {
    flex: 1,
    color: "#B91C1C",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
  },
  retryBtn: {
    marginTop: 10,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  retryText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 12,
  },
});
