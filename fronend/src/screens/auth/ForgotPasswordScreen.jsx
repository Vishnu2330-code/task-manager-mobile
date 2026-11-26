import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen({ navigation, route }) {
  const [email, setEmail] = useState(route.params?.email || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [devToken, setDevToken] = useState("");

  const handleRequest = async () => {
    setError("");
    setInfoMessage("");
    setDevToken("");

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const result = await authApi.forgotPassword(cleanEmail);
      setInfoMessage(result.message || "Password reset requested.");
      if (result.devResetToken) {
        setDevToken(result.devResetToken);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Forgot Password"
        subtitle="Generate a secure password reset token"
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
              label="Account Email"
              icon="mail-outline"
              placeholder="you@company.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <PrimaryButton
              title="Send Reset Code"
              onPress={handleRequest}
              loading={busy}
              icon="key-outline"
            />

            {infoMessage ? (
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>{infoMessage}</Text>
                {devToken ? (
                  <View style={styles.tokenBox}>
                    <Text style={styles.tokenLabel}>Dev Reset Token:</Text>
                    <Text selectable style={styles.tokenVal}>
                      {devToken}
                    </Text>
                  </View>
                ) : null}

                <PrimaryButton
                  title="Continue to Reset Password"
                  variant="outline"
                  onPress={() =>
                    navigation.navigate("ResetPassword", { token: devToken })
                  }
                  style={{ marginTop: 14 }}
                />
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() => navigation.navigate("ResetPassword")}
            >
              <Text style={styles.linkText}>Already have a reset token?</Text>
            </TouchableOpacity>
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
  infoBox: {
    marginTop: 18,
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    padding: 14,
  },
  infoText: {
    color: colors.textPrimary,
    fontSize: 13,
    lineHeight: 19,
  },
  tokenBox: {
    marginTop: 10,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 10,
  },
  tokenLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
  tokenVal: {
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 4,
  },
  linkBtn: {
    marginTop: 18,
    alignItems: "center",
  },
  linkText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
  },
});
