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
import { useProjects } from "../../context/ProjectsContext";
import { colors, shadows } from "../../theme/colors";
import { getId } from "../../utils/permissions";

export default function ProjectFormScreen({ navigation, route }) {
  const existing = route.params?.project || null;
  const { projectApi, reloadProjects } = useProjects();

  const [name, setName] = useState(existing?.name || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Project name is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
      };

      if (existing) {
        await projectApi.updateProject(getId(existing), payload);
      } else {
        await projectApi.createProject(payload);
      }

      await reloadProjects().catch(() => {});
      navigation.goBack();
    } catch (err) {
      Alert.alert("Save Failed", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title={existing ? "Edit Project" : "New Project"}
        subtitle={
          existing
            ? "Update project information"
            : "Create a new collaborative workspace"
        }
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
            <CustomInput
              label="Project Name *"
              icon="folder-outline"
              placeholder="e.g., Mobile App Redesign"
              value={name}
              onChangeText={setName}
            />

            <CustomInput
              label="Description"
              icon="document-text-outline"
              placeholder="Describe goals, milestones, and deliverables"
              value={description}
              onChangeText={setDescription}
              multiline
            />

            <PrimaryButton
              title={existing ? "Save Changes" : "Create Project"}
              onPress={handleSave}
              loading={saving}
              icon="checkmark-circle-outline"
              style={{ marginTop: 8 }}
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
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
