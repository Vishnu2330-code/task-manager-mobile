import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useDrawer } from "../../context/DrawerContext";
import { userService } from "../../services/userService";

import GradientHeader from "../../components/GradientHeader";
import CustomInput from "../../components/CustomInput";
import PrimaryButton from "../../components/PrimaryButton";
import ProfileAvatar from "../../components/ProfileAvatar";
import ErrorState from "../../components/ErrorState";
import { colors, shadows } from "../../theme/colors";
import { formatRelativeTime } from "../../utils/formatters";
import { getId } from "../../utils/permissions";

const ROLES = ["member", "manager", "admin"];

export default function AdminUsersScreen({ navigation }) {
  const { authenticatedRequest } = useAuth();
  const { setActiveRoute } = useDrawer();

  const api = useMemo(
    () => userService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [users, setUsers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [inviteRole, setInviteRole] = useState("manager");
  const [inviteEmail, setInviteEmail] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [creatingInvite, setCreatingInvite] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [usersRes, invRes] = await Promise.all([
        api.listUsers({ limit: 50 }),
        api.listInvitations(),
      ]);
      setUsers(usersRes.users);
      setInvitations(invRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useFocusEffect(
    useCallback(() => {
      setActiveRoute("AdminUsers");
      loadAll();
    }, [loadAll, setActiveRoute])
  );

  const handleCreateInvite = async () => {
    setCreatingInvite(true);
    setGeneratedCode("");
    try {
      const res = await api.createInvitation({
        role: inviteRole,
        email: inviteEmail.trim(),
      });
      setGeneratedCode(res.code);
      setInviteEmail("");
      await loadAll();
    } catch (err) {
      Alert.alert("Invitation Failed", err.message);
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleRoleChange = (targetUser, nextRole) => {
    if (targetUser.role === nextRole) return;
    Alert.alert(
      "Update Role",
      `Change ${targetUser.name} to ${nextRole.toUpperCase()}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            try {
              await api.updateUserRole(getId(targetUser), nextRole);
              await loadAll();
            } catch (err) {
              Alert.alert("Update Failed", err.message);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Users & Invitations"
        subtitle="Admin role management & invite codes"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadAll}
            colors={[colors.primary]}
          />
        }
      >
        <ErrorState message={error} onRetry={loadAll} />

        <View style={[styles.card, shadows.card]}>
          <Text style={styles.cardTitle}>Issue Single-Use Invitation Code</Text>
          <Text style={styles.cardSub}>
            Share the generated code with an authorized Manager or Admin.
          </Text>

          <View style={styles.rolePickRow}>
            {["manager", "admin"].map((r) => {
              const active = inviteRole === r;
              return (
                <TouchableOpacity
                  key={r}
                  onPress={() => setInviteRole(r)}
                  style={[styles.roleChoice, active && styles.roleChoiceActive]}
                >
                  <Text
                    style={
                      active
                        ? styles.roleChoiceTextActive
                        : styles.roleChoiceText
                    }
                  >
                    {r.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <CustomInput
            placeholder="Optional: lock invitation to email"
            icon="mail-outline"
            value={inviteEmail}
            onChangeText={setInviteEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <PrimaryButton
            title="Generate Invitation Code"
            icon="key-outline"
            loading={creatingInvite}
            onPress={handleCreateInvite}
          />

          {generatedCode ? (
            <View style={styles.codeBox}>
              <Text style={styles.codeLabel}>One-Time Invitation Code:</Text>
              <Text selectable style={styles.codeValue}>
                {generatedCode}
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>
          Registered Users ({users.length})
        </Text>

        {users.map((u) => (
          <View key={getId(u)} style={[styles.userCard, shadows.soft]}>
            <View style={styles.userTop}>
              <ProfileAvatar name={u.name} size={40} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.userName}>{u.name}</Text>
                <Text style={styles.userEmail}>{u.email}</Text>
              </View>
            </View>

            <View style={styles.roleButtons}>
              {ROLES.map((r) => {
                const active = u.role === r;
                return (
                  <TouchableOpacity
                    key={r}
                    onPress={() => handleRoleChange(u, r)}
                    style={[styles.smallBtn, active && styles.smallBtnActive]}
                  >
                    <Text
                      style={
                        active
                          ? styles.smallBtnTextActive
                          : styles.smallBtnText
                      }
                    >
                      {r.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}

        <Text style={styles.sectionTitle}>
          Recent Invitations ({invitations.length})
        </Text>

        {invitations.map((inv) => (
          <View key={getId(inv)} style={[styles.userCard, shadows.soft]}>
            <View style={styles.rowBetween}>
              <Text style={styles.userName}>{inv.codePreview}</Text>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor:
                      inv.status === "active"
                        ? colors.successLight
                        : colors.primaryLight,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "800",
                    color:
                      inv.status === "active"
                        ? colors.success
                        : colors.primary,
                  }}
                >
                  {inv.status.toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={styles.userEmail}>
              Role: {inv.role.toUpperCase()}
              {inv.email ? ` · ${inv.email}` : ""} ·{" "}
              {formatRelativeTime(inv.createdAt)}
            </Text>
          </View>
        ))}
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
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
  },
  cardSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 14,
  },
  rolePickRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  roleChoice: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  roleChoiceActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleChoiceText: {
    fontWeight: "700",
    color: colors.textSecondary,
    fontSize: 13,
  },
  roleChoiceTextActive: {
    fontWeight: "700",
    color: colors.white,
    fontSize: 13,
  },
  codeBox: {
    marginTop: 14,
    backgroundColor: colors.primaryLight,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
  },
  codeLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primaryDark,
  },
  codeValue: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.primary,
    marginTop: 4,
    letterSpacing: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 10,
    marginTop: 4,
  },
  userCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  userTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  userName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  userEmail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  roleButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  smallBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  smallBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  smallBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  smallBtnTextActive: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.white,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
});
