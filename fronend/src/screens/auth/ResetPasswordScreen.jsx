import React, { useState } from "react";
import {
  View,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";

import GradientHeader from "../../components/GradientHeader";
import CustomInput from "../../components/CustomInput";
import PrimaryButton from "../../components/PrimaryButton";
import ErrorState from "../../components/ErrorState";
import { authApi } from "../../services/api";
import { colors, shadows } from "../../theme/colors";

export default function ResetPasswordScreen({ navigation, route }) {
  const [token, setToken] = useState(route.params?.token || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleReset = async () => {
    setError("");
    if (!token.trim()) {
      setError("Reset token is required.");
      return;
    }
    if (newPassword.length < 12) {
      setError("New password must be at least 12 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const res = await authApi.resetPassword(token.trim(), newPassword);
      Alert.alert("Password Updated", res.message || "Please sign in again.", [
        {
          text: "Go to Role Selection",
          onPress: () => navigation.navigate("RoleSelection"),
        },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Reset Password"
        subtitle="Choose a new secure 12+ character password"
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.card, shadows.card]}>
            <ErrorState message={error} />

            <CustomInput
              label="Reset Token"
              icon="key-outline"
              placeholder="Paste reset token"
              value={token}
              onChangeText={setToken}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <CustomInput
              label="New Password (12+ characters)"
              icon="lock-closed-outline"
              placeholder="Enter new password"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />

            <CustomInput
              label="Confirm New Password"
              icon="shield-checkmark-outline"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            <PrimaryButton
              title="Update Password"
              onPress={handleReset}
              loading={busy}
              icon="checkmark-circle-outline"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { padding: 20, flexGrow: 1 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
