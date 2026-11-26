import React, { useEffect, useState } from "react";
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
import {
  getRememberedEmail,
  saveRememberedEmail,
  removeRememberedEmail,
} from "../../services/tokenStorage";
import { colors, shadows } from "../../theme/colors";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RoleLoginForm({ navigation, role = "member" }) {
  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.member;
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getRememberedEmail(role)
      .then((saved) => {
        if (active && saved) {
          setEmail(saved);
          setRememberMe(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [role]);

  const IconComp =
    cfg.iconFamily === "MaterialCommunityIcons"
      ? MaterialCommunityIcons
      : Ionicons;

  const handleLogin = async () => {
    setError("");
    const cleanEmail = email.trim().toLowerCase();

    if (!EMAIL_RE.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setBusy(true);
    try {
      await login(cleanEmail, password, role);
      if (rememberMe) {
        await saveRememberedEmail(role, cleanEmail);
      } else {
        await removeRememberedEmail(role);
      }
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title={cfg.title}
        subtitle={`Sign in to your ${cfg.label} workspace`}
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
              <IconComp name={cfg.iconName} size={32} color={cfg.iconColor} />
            </View>

            <Text style={styles.cardTitle}>Welcome Back</Text>
            <Text style={styles.cardSub}>{cfg.description}</Text>

            <ErrorState message={error} />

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
              label="Password"
              icon="lock-closed-outline"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
            />

            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.rememberRow}
                onPress={() => setRememberMe((prev) => !prev)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={rememberMe ? "checkbox" : "square-outline"}
                  size={20}
                  color={rememberMe ? colors.primary : colors.textSecondary}
                />
                <Text style={styles.rememberText}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("ForgotPassword", {
                    email: email.trim(),
                  })
                }
              >
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            <PrimaryButton
              title={`Sign In as ${cfg.label}`}
              onPress={handleLogin}
              loading={busy}
              icon="log-in-outline"
            />

            <View style={styles.footerRow}>
              <Text style={styles.footerMuted}>
                {role === "member"
                  ? "Don't have an account? "
                  : `Have an authorized ${cfg.label} code? `}
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate(cfg.signupRoute)}
              >
                <Text style={styles.signupLink}>Create Account</Text>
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
    width: 66,
    height: 66,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.textPrimary,
    textAlign: "center",
  },
  cardSub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 5,
    marginBottom: 22,
    lineHeight: 19,
  },
  optionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
    marginTop: 2,
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rememberText: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: "500",
  },
  forgotText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: "700",
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    marginTop: 20,
  },
  footerMuted: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  signupLink: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 13,
  },
});
