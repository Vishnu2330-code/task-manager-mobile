import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useDrawer } from "../../context/DrawerContext";
import { useNotifications } from "../../context/NotificationsContext";

import GradientHeader from "../../components/GradientHeader";
import ProfileAvatar from "../../components/ProfileAvatar";
import ConfirmationModal from "../../components/ConfirmationModal";
import { colors, shadows } from "../../theme/colors";
import { isAdmin } from "../../utils/permissions";

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { openDrawer, setActiveRoute } = useDrawer();
  const { unreadCount } = useNotifications();

  const [logoutVisible, setLogoutVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setActiveRoute("Profile");
    }, [setActiveRoute])
  );

  const handleLogout = async () => {
    setBusy(true);
    try {
      setLogoutVisible(false);
      await logout();
    } finally {
      setBusy(false);
    }
  };

  const rows = [
    {
      label: "Notifications",
      sub: `${unreadCount} unread alerts`,
      icon: "notifications-outline",
      color: colors.primary,
      bg: colors.primaryLight,
      onPress: () => navigation.navigate("Notifications"),
    },
    {
      label: "Activity History",
      sub: "Review project & task audit logs",
      icon: "time-outline",
      color: "#EA580C",
      bg: "#FFF7ED",
      onPress: () => navigation.navigate("Main", { screen: "Activity" }),
    },
    ...(isAdmin(user)
      ? [
          {
            label: "Users & Invitations",
            sub: "Manage roles and generate invite codes",
            icon: "shield-checkmark-outline",
            color: "#E11D48",
            bg: "#FFE4E6",
            onPress: () => navigation.navigate("AdminUsers"),
          },
        ]
      : []),
    {
      label: "App Settings",
      sub: "API connection, diagnostics & permissions",
      icon: "settings-outline",
      color: "#0284C7",
      bg: "#E0F2FE",
      onPress: () => navigation.navigate("Settings"),
    },
  ];

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Profile"
        subtitle="Account details & preferences"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
        rightIcon="menu"
        onRightPress={openDrawer}
      />

      <ScrollView contentContainerStyle={styles.body}>
        <View style={[styles.profileCard, shadows.card]}>
          <ProfileAvatar name={user?.name} size={74} />
          <Text style={styles.name}>{user?.name || "User"}</Text>
          <Text style={styles.email}>{user?.email || ""}</Text>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>
              {user?.role?.toUpperCase() || "MEMBER"}
            </Text>
          </View>
        </View>

        {rows.map((row) => (
          <TouchableOpacity
            key={row.label}
            style={[styles.menuRow, shadows.soft]}
            activeOpacity={0.85}
            onPress={row.onPress}
          >
            <View style={[styles.iconBox, { backgroundColor: row.bg }]}>
              <Ionicons name={row.icon} size={20} color={row.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{row.label}</Text>
              <Text style={styles.menuSub}>{row.sub}</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => setLogoutVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      <ConfirmationModal
        visible={logoutVisible}
        title="Logout"
        message="Are you sure you want to sign out?"
        confirmText="Logout"
        destructive
        loading={busy}
        onCancel={() => setLogoutVisible(false)}
        onConfirm={handleLogout}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { padding: 18, paddingBottom: 32 },
  profileCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  name: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.textPrimary,
    marginTop: 12,
  },
  email: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
  },
  rolePill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 16,
    marginTop: 12,
  },
  roleText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  menuSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.dangerLight,
    padding: 16,
    borderRadius: 16,
    marginTop: 10,
  },
  logoutText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: "700",
  },
});
