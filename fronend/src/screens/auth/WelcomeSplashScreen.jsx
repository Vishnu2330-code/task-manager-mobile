import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const WELCOME_ILLUSTRATION = require("../../../assets/welcome-illustration.png");

function ClipboardLogo() {
  return (
    <View style={styles.logoWrap}>
      {/* Top clipboard clip */}
      <View style={styles.clipCap}>
        <View style={styles.clipHole} />
      </View>

      {/* Main glowing outlined clipboard body */}
      <View style={styles.clipBody}>
        <View style={styles.clipRow}>
          <Ionicons name="checkmark" size={18} color="#FFFFFF" />
          <View style={styles.clipLine} />
        </View>
        <View style={[styles.clipRow, { marginTop: 6 }]}>
          <Ionicons name="checkmark" size={18} color="#FFFFFF" />
          <View style={styles.clipLine} />
        </View>
      </View>
    </View>
  );
}

export default function WelcomeSplashScreen({ navigation, isRestoring = false }) {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(22)).current;
  const scaleAnim = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 520,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim, slideAnim]);

  return (
    <LinearGradient
      colors={["#3B2EB3", "#4934C6", "#5E33D6", "#7439E2"]}
      locations={[0, 0.35, 0.72, 1]}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 24) + 28,
          paddingBottom: Math.max(insets.bottom, 24) + 18,
        },
      ]}
    >
      {/* Top Logo + Title + Tagline */}
      <Animated.View
        style={[
          styles.hero,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <ClipboardLogo />
        <Text style={styles.appName}>Task Manager</Text>
        <Text style={styles.tagline}>Plan · Assign · Track · Complete</Text>
      </Animated.View>

      {/* Center Seamless Illustration */}
      <Animated.View
        style={[
          styles.illustrationWrap,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Image
          source={WELCOME_ILLUSTRATION}
          style={styles.illustration}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Bottom White Pill CTA Button */}
      <Animated.View
        style={[
          styles.footer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {isRestoring ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.loadingText}>Restoring secure session...</Text>
          </View>
        ) : (
          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.ctaButton}
            onPress={() => navigation.replace("RoleSelection")}
          >
            <Text style={styles.ctaText}>Get Started</Text>
            <Ionicons
              name="arrow-forward"
              size={20}
              color="#5C2ED9"
              style={styles.ctaArrow}
            />
          </TouchableOpacity>
        )}
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
    alignItems: "center",
  },
  hero: {
    alignItems: "center",
    width: "100%",
  },
  logoWrap: {
    alignItems: "center",
    marginBottom: 20,
  },
  clipCap: {
    width: 34,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#F3EFFF",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
    marginBottom: -7,
  },
  clipHole: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#4D34C7",
  },
  clipBody: {
    width: 74,
    height: 82,
    borderRadius: 18,
    borderWidth: 3.5,
    borderColor: "#EFE9FF",
    backgroundColor: "rgba(133, 86, 245, 0.38)",
    paddingHorizontal: 13,
    paddingTop: 18,
    paddingBottom: 12,
    justifyContent: "center",
    shadowColor: "#C4B5FD",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 6,
  },
  clipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  clipLine: {
    flex: 1,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  appName: {
    fontSize: 34,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.2,
    textAlign: "center",
  },
  tagline: {
    fontSize: 15,
    color: "rgba(255,255,255,0.88)",
    marginTop: 10,
    fontWeight: "500",
    letterSpacing: 0.4,
    textAlign: "center",
  },
  illustrationWrap: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
  },
  illustration: {
    width: "104%",
    maxWidth: 360,
    height: undefined,
    aspectRatio: 944 / 864,
    maxHeight: 340,
  },
  footer: {
    width: "100%",
    paddingHorizontal: 6,
    marginBottom: 8,
  },
  ctaButton: {
    width: "100%",
    height: 58,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1E104E",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 8,
  },
  ctaText: {
    color: "#5C2ED9",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  ctaArrow: {
    marginLeft: 10,
  },
  loadingWrap: {
    alignItems: "center",
    paddingVertical: 10,
  },
  loadingText: {
    color: "rgba(255,255,255,0.9)",
    marginTop: 10,
    fontSize: 14,
    fontWeight: "500",
  },
});
