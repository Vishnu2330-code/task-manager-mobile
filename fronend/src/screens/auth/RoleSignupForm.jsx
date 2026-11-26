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
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import GradientHeader from "../../components/GradientHeader";
import CustomInput from "../../components/CustomInput";
import PrimaryButton from "../../components/PrimaryButton";
import ErrorState from "../../components/ErrorState";
import { useAuth } from "../../context/AuthContext";
import { ROLE_CONFIG } from "../../constants/roles";
import { colors, shadows } from "../../theme/colors";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RoleSignupForm({ navigation, role = "member" }) {
  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.member;
  const { signup } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const IconComp =
    cfg.iconFamily === "MaterialCommunityIcons"
      ? MaterialCommunityIcons
      : Ionicons;

  const handleSignup = async () => {
    setError("");
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError("Full name is required.");
      return;
    }

    if (!EMAIL_RE.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 12) {
      setError("Password must be at least 12 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (role !== "member" && !inviteCode.trim()) {
      setError(
        `An authorized ${cfg.label} invitation code is required.`
      );
      return;
    }

    setBusy(true);
    try {
      await signup(
        {
          name: cleanName,
          email: cleanEmail,
          password,
          requestedRole: role,
          ...(role !== "member" ? { inviteCode: inviteCode.trim() } : {}),
        },
        role
      );
    } catch (err) {
      setError(err.message || "Signup failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title={cfg.signupTitle}
        subtitle={`Create your ${cfg.label} account`}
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
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, shadows.card]}>
            <View style={[styles.roleIcon, { backgroundColor: cfg.iconBg }]}>
              <IconComp name={cfg.iconName} size={30} color={cfg.iconColor} />
            </View>

            <Text style={styles.cardTitle}>Create Account</Text>
            <Text style={styles.cardSub}>
              {role === "member"
                ? "Sign up to collaborate on assigned tasks and projects"
                : `${cfg.label} accounts require backend-verified invitation authorization`}
            </Text>

            <ErrorState message={error} />

            <CustomInput
              label="Full Name"
              icon="person-outline"
              placeholder="Enter your full name"
              value={name}
              onChangeText={setName}
              autoComplete="name"
            />

            <CustomInput
              label="Email Address"
              icon="mail-outline"
              placeholder="you@company.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
            />

            <CustomInput
              label="Password (12+ characters)"
              icon="lock-closed-outline"
              placeholder="Create a strong password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
            />

            <CustomInput
              label="Confirm Password"
              icon="shield-checkmark-outline"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            {role !== "member" ? (
              <View style={styles.inviteNotice}>
                <View style={styles.inviteHeader}>
                  <Ionicons name="key-outline" size={16} color={colors.primary} />
                  <Text style={styles.inviteTitle}>
                    Authorized Invitation Required
                  </Text>
                </View>
                <CustomInput
                  placeholder={`Enter ${cfg.label} invitation code`}
                  icon="ticket-outline"
                  value={inviteCode}
                  onChangeText={setInviteCode}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={{ marginBottom: 0 }}
                />
              </View>
            ) : null}

            <PrimaryButton
              title={`Create ${cfg.label} Account`}
              onPress={handleSignup}
              loading={busy}
              icon="person-add-outline"
              style={{ marginTop: 8 }}
            />

            <View style={styles.footerRow}>
              <Text style={styles.footerMuted}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate(cfg.loginRoute)}
              >
                <Text style={styles.loginLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  scroll: {
    padding: 20,
    paddingBottom: 34,
    flexGrow: 1,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.textPrimary,
    textAlign: "center",
  },
  cardSub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 19,
  },
  inviteNotice: {
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  inviteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  inviteTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primaryDark,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 18,
  },
  footerMuted: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  loginLink: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
  },
});
