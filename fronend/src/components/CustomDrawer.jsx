import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Animated,
  ScrollView,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../context/AuthContext";
import { useDrawer } from "../context/DrawerContext";
import { useNotifications } from "../context/NotificationsContext";
import ProfileAvatar from "./ProfileAvatar";
import ConfirmationModal from "./ConfirmationModal";
import { colors } from "../theme/colors";
import { isAdmin } from "../utils/permissions";

const DRAWER_WIDTH = Math.min(305, Math.round(Dimensions.get("window").width * 0.8));

export default function CustomDrawer({ navigationRef }) {
  const { user, logout } = useAuth();
  const { isOpen, activeRoute, setActiveRoute, closeDrawer } = useDrawer();
  const { unreadCount } = useNotifications();
  const insets = useSafeAreaInsets();

  const [visible, setVisible] = useState(false);
  const [logoutModal, setLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => setVisible(false));
    }
  }, [isOpen, visible, slideAnim, fadeAnim]);

  const navigateTo = (key, target, params) => {
    setActiveRoute(key);
    closeDrawer();
    if (navigationRef?.current?.isReady()) {
      navigationRef.current.navigate(target, params);
    }
  };

  const menuItems = [
    {
      key: "Home",
      label: "Dashboard",
      icon: "grid-outline",
      onPress: () => navigateTo("Home", "Main", { screen: "Home" }),
    },
    {
      key: "Projects",
      label: "Projects",
      icon: "folder-outline",
      onPress: () => navigateTo("Projects", "Main", { screen: "Projects" }),
    },
    {
      key: "Tasks",
      label: "Tasks",
      icon: "checkbox-outline",
      onPress: () => navigateTo("Tasks", "Main", { screen: "Tasks" }),
    },
    {
      key: "Notifications",
      label: "Notifications",
      icon: "notifications-outline",
      badge: unreadCount,
      onPress: () => navigateTo("Notifications", "Notifications"),
    },
    {
      key: "Activity",
      label: "Activity Log",
      icon: "time-outline",
      onPress: () => navigateTo("Activity", "Main", { screen: "Activity" }),
    },
    ...(isAdmin(user)
      ? [
          {
            key: "AdminUsers",
            label: "Users",
            icon: "people-outline",
            onPress: () => navigateTo("AdminUsers", "AdminUsers"),
          },
        ]
      : []),
    {
      key: "Profile",
      label: "My Profile",
      icon: "person-outline",
      onPress: () => navigateTo("Profile", "Profile"),
    },
    {
      key: "Settings",
      label: "Settings",
      icon: "settings-outline",
      onPress: () => navigateTo("Settings", "Settings"),
    },
  ];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      setLogoutModal(false);
      closeDrawer();
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  if (!visible && !logoutModal) return null;

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={closeDrawer}
      >
        <View style={styles.root}>
          <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closeDrawer}
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.drawer,
              {
                width: DRAWER_WIDTH,
                transform: [{ translateX: slideAnim }],
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <LinearGradient
              colors={colors.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.profileHeader,
                { paddingTop: Math.max(insets.top, 18) + 14 },
              ]}
            >
              <ProfileAvatar
                name={user?.name}
                size={56}
                bgColor="rgba(255,255,255,0.22)"
                borderColor="rgba(255,255,255,0.65)"
              />
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name || "User"}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user?.email || ""}
              </Text>
              <View style={styles.rolePill}>
                <Text style={styles.roleText}>
                  {user?.role?.toUpperCase() || "MEMBER"}
                </Text>
              </View>
            </LinearGradient>

            <ScrollView
              style={styles.menuList}
              contentContainerStyle={{ paddingVertical: 14 }}
            >
              {menuItems.map((item) => {
                const active = activeRoute === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    onPress={item.onPress}
                    style={[styles.menuRow, active && styles.menuRowActive]}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={item.icon}
                      size={21}
                      color={active ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.menuLabel,
                        active && styles.menuLabelActive,
                      ]}
                    >
                      {item.label}
                    </Text>

                    {item.badge > 0 ? (
                      <View style={styles.countBadge}>
                        <Text style={styles.countText}>
                          {item.badge > 99 ? "99+" : item.badge}
                        </Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.footer}>
              <TouchableOpacity
                style={styles.logoutRow}
                onPress={() => setLogoutModal(true)}
                activeOpacity={0.75}
              >
                <Ionicons name="log-out-outline" size={21} color={colors.danger} />
                <Text style={styles.logoutText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      <ConfirmationModal
        visible={logoutModal}
        title="Sign Out"
        message="Are you sure you want to log out of Task Manager?"
        confirmText="Logout"
        destructive
        loading={loggingOut}
        onCancel={() => setLogoutModal(false)}
        onConfirm={handleLogout}
      />
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: "row",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(21, 21, 47, 0.45)",
  },
  drawer: {
    height: "100%",
    backgroundColor: colors.white,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    overflow: "hidden",
    elevation: 16,
  },
  profileHeader: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  userName: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.white,
    marginTop: 12,
  },
  userEmail: {
    fontSize: 13,
    color: "rgba(255,255,255,0.82)",
    marginTop: 2,
  },
  rolePill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    marginTop: 10,
  },
  roleText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  menuList: {
    flex: 1,
    paddingHorizontal: 12,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 4,
  },
  menuRowActive: {
    backgroundColor: colors.primaryLight,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
    marginLeft: 14,
    flex: 1,
  },
  menuLabelActive: {
    color: colors.primary,
    fontWeight: "700",
  },
  countBadge: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "700",
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.dangerLight,
  },
  logoutText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: "700",
    marginLeft: 12,
  },
});
