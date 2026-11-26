import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DashboardScreen from "../screens/dashboard/DashboardScreen";
import ProjectsScreen from "../screens/projects/ProjectsScreen";
import TasksScreen from "../screens/tasks/TasksScreen";
import ActivityLogsScreen from "../screens/profile/ActivityLogsScreen";
import { colors } from "../theme/colors";

const Tab = createBottomTabNavigator();

const ICONS = {
  Home: { active: "home", inactive: "home-outline" },
  Projects: { active: "folder", inactive: "folder-outline" },
  Tasks: { active: "checkbox", inactive: "checkbox-outline" },
  Activity: { active: "time", inactive: "time-outline" },
};

export default function MainTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarIcon: ({ focused, color, size }) => {
          const iconSet = ICONS[route.name] || ICONS.Home;
          return (
            <Ionicons
              name={focused ? iconSet.active : iconSet.inactive}
              size={size}
              color={color}
            />
          );
        },
        tabBarStyle: {
          height: 60 + Math.max(insets.bottom, 4),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
        },
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Projects" component={ProjectsScreen} />
      <Tab.Screen name="Tasks" component={TasksScreen} />
      <Tab.Screen name="Activity" component={ActivityLogsScreen} />
    </Tab.Navigator>
  );
}
