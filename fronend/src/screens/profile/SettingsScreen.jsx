import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useDrawer } from "../../context/DrawerContext";
import { API_URL } from "../../config/apiConfig";
import { authApi } from "../../services/api";

import GradientHeader from "../../components/GradientHeader";
import PrimaryButton from "../../components/PrimaryButton";
import { colors, shadows } from "../../theme/colors";

const ROLE_CAPABILITIES = {
  admin: [
    "Manage users and issue Admin/Manager invitations",
    "Create, edit, archive, and delete projects",
    "Create, assign, reassign, and delete tasks",
    "View all project boards, comments, and activity logs",
  ],
  manager: [
    "Create and manage authorized projects",
    "Add and remove project members",
    "Create, edit, assign, and track project tasks",
    "View project analytics, notifications, and activity logs",
  ],
  member: [
    "View assigned projects and Kanban boards",
    "View assigned tasks and upcoming deadlines",
    "Update status on tasks assigned to you",
    "Collaborate via threaded task comments",
  ],
};

export default function SettingsScreen({ navigation }) {
  const { user } = useAuth();
  const { setActiveRoute } = useDrawer();

  const [checking, setChecking] = useState(false);
  const [healthStatus, setHealthStatus] = useState(null);

  useFocusEffect(
    useCallback(() => {
      setActiveRoute("Settings");
    }, [setActiveRoute])
  );

  const testConnection = async () => {
    setChecking(true);
    setHealthStatus(null);
    try {
      const res = await authApi.health();
      setHealthStatus({
        ok: true,
        text: `Connected (${res.database || "ok"})`,
      });
    } catch (err) {
      setHealthStatus({
        ok: false,
        text: err.message,
      });
    } finally {
      setChecking(false);
    }
  };

  const capabilities = ROLE_CAPABILITIES[user?.role] || ROLE_CAPABILITIES.member;

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Settings"
        subtitle="Workspace & server diagnostics"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.body}>
        <View style={[styles.card, shadows.card]}>
          <Text style={styles.cardTitle}>Backend API Connection</Text>
          <Text style={styles.label}>Active Server Endpoint</Text>
          <Text selectable style={styles.urlValue}>
            {API_URL}
          </Text>

          {healthStatus ? (
            <View
              style={[
                styles.statusBox,
                {
                  backgroundColor: healthStatus.ok
                    ? colors.successLight
                    : colors.dangerLight,
                },
              ]}
            >
              <Ionicons
                name={healthStatus.ok ? "checkmark-circle" : "alert-circle"}
                size={18}
                color={healthStatus.ok ? colors.success : colors.danger}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: healthStatus.ok ? colors.success : colors.danger },
                ]}
              >
                {healthStatus.text}
              </Text>
            </View>
          ) : null}

          <PrimaryButton
            title="Test Server Health"
            variant="outline"
            icon="pulse-outline"
            loading={checking}
            onPress={testConnection}
            style={{ marginTop: 14 }}
          />
        </View>

        <View style={[styles.card, shadows.soft]}>
          <Text style={styles.cardTitle}>
            Your Permissions ({user?.role?.toUpperCase()})
          </Text>
          {capabilities.map((item) => (
            <View key={item} style={styles.capRow}>
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={colors.primary}
              />
              <Text style={styles.capText}>{item}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.card, shadows.soft]}>
          <Text style={styles.cardTitle}>About</Text>
          <Text style={styles.aboutText}>Task Manager Mobile v2.0.0</Text>
          <Text style={styles.aboutSub}>
            Secured with JWT Access Tokens, Rotating Refresh Tokens, and Expo
            SecureStore.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { padding: 18, paddingBottom: 32 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  urlValue: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: "700",
    marginTop: 4,
    backgroundColor: colors.primaryLight,
    padding: 10,
    borderRadius: 10,
  },
  statusBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
  },
  statusText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
  },
  capRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 10,
  },
  capText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  aboutText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  aboutSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
});
