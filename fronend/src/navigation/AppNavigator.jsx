import React from "react";
import {
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAuth } from "../context/AuthContext";
import { ProjectsProvider } from "../context/ProjectsContext";
import { NotificationsProvider } from "../context/NotificationsContext";
import { DrawerProvider } from "../context/DrawerContext";
import CustomDrawer from "../components/CustomDrawer";

// Auth screens (Screens 1-4 + Forgot/Reset Password)
import WelcomeSplashScreen from "../screens/auth/WelcomeSplashScreen";
import RoleSelectionScreen from "../screens/auth/RoleSelectionScreen";
import AdminLoginScreen from "../screens/auth/AdminLoginScreen";
import ManagerLoginScreen from "../screens/auth/ManagerLoginScreen";
import MemberLoginScreen from "../screens/auth/MemberLoginScreen";
import AdminSignupScreen from "../screens/auth/AdminSignupScreen";
import ManagerSignupScreen from "../screens/auth/ManagerSignupScreen";
import MemberSignupScreen from "../screens/auth/MemberSignupScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import ResetPasswordScreen from "../screens/auth/ResetPasswordScreen";

// Authenticated screens (Screens 5-10 + Supporting Views)
import MainTabs from "./MainTabs";
import ProjectDetailsScreen from "../screens/projects/ProjectDetailsScreen";
import ProjectFormScreen from "../screens/projects/ProjectFormScreen";
import MembersScreen from "../screens/projects/MembersScreen";
import TaskDetailsScreen from "../screens/tasks/TaskDetailsScreen";
import TaskFormScreen from "../screens/tasks/TaskFormScreen";
import AssignTaskScreen from "../screens/tasks/AssignTaskScreen";
import CommentsScreen from "../screens/tasks/CommentsScreen";
import NotificationsScreen from "../screens/notifications/NotificationsScreen";
import ActivityLogsScreen from "../screens/profile/ActivityLogsScreen";
import ProfileScreen from "../screens/profile/ProfileScreen";
import SettingsScreen from "../screens/profile/SettingsScreen";
import AdminUsersScreen from "../screens/admin/AdminUsersScreen";

const Stack = createNativeStackNavigator();
export const navigationRef = createNavigationContainerRef();

function AuthenticatedApp() {
  return (
    <ProjectsProvider>
      <NotificationsProvider>
        <DrawerProvider>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="ProjectDetails"
              component={ProjectDetailsScreen}
            />
            <Stack.Screen name="ProjectForm" component={ProjectFormScreen} />
            <Stack.Screen name="Members" component={MembersScreen} />
            <Stack.Screen
              name="ProjectActivity"
              component={ActivityLogsScreen}
            />
            <Stack.Screen name="TaskDetails" component={TaskDetailsScreen} />
            <Stack.Screen name="TaskForm" component={TaskFormScreen} />
            <Stack.Screen name="AssignTask" component={AssignTaskScreen} />
            <Stack.Screen name="Comments" component={CommentsScreen} />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
            />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
          </Stack.Navigator>

          <CustomDrawer navigationRef={navigationRef} />
        </DrawerProvider>
      </NotificationsProvider>
    </ProjectsProvider>
  );
}

function UnauthenticatedApp() {
  return (
    <Stack.Navigator
      initialRouteName="WelcomeSplash"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="WelcomeSplash" component={WelcomeSplashScreen} />
      <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
      <Stack.Screen name="AdminLogin" component={AdminLoginScreen} />
      <Stack.Screen name="ManagerLogin" component={ManagerLoginScreen} />
      <Stack.Screen name="MemberLogin" component={MemberLoginScreen} />
      <Stack.Screen name="AdminSignup" component={AdminSignupScreen} />
      <Stack.Screen name="ManagerSignup" component={ManagerSignupScreen} />
      <Stack.Screen name="MemberSignup" component={MemberSignupScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return <WelcomeSplashScreen isRestoring />;
  }

  return (
    <NavigationContainer ref={navigationRef}>
      {user ? <AuthenticatedApp /> : <UnauthenticatedApp />}
    </NavigationContainer>
  );
}
