import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import RoleCard from "../../components/RoleCard";
import { ROLE_LIST } from "../../constants/roles";
import { colors } from "../../theme/colors";

export default function RoleSelectionScreen({ navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={colors.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.hero,
          { paddingTop: Math.max(insets.top, 20) + 22 },
        ]}
      >
        <View style={styles.logoBadge}>
          <MaterialCommunityIcons
            name="clipboard-check-outline"
            size={30}
            color={colors.primary}
          />
        </View>
        <Text style={styles.title}>Choose Your Role</Text>
        <Text style={styles.subtitle}>
          Select your workspace role to continue to your dedicated portal
        </Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
      >
        {ROLE_LIST.map((roleConfig) => (
          <RoleCard
            key={roleConfig.role}
            roleConfig={roleConfig}
            onPress={() => navigation.navigate(roleConfig.loginRoute)}
          />
        ))}

        <View style={styles.securityNote}>
          <Text style={styles.securityText}>
            Role permissions are strictly verified on the server. Elevated
            Admin and Manager accounts require authorized invitation codes.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    paddingHorizontal: 24,
    paddingBottom: 34,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: "center",
  },
  logoBadge: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.white,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.86)",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 20,
  },
  body: {
    padding: 20,
    paddingTop: 26,
    flexGrow: 1,
  },
  securityNote: {
    marginTop: 8,
    backgroundColor: colors.primaryLight,
    borderRadius: 14,
    padding: 14,
  },
  securityText: {
    fontSize: 12,
    color: colors.primaryDark,
    lineHeight: 18,
    textAlign: "center",
    fontWeight: "500",
  },
});
