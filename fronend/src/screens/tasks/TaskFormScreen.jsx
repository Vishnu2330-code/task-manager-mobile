import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";

import GradientHeader from "../../components/GradientHeader";
import CustomInput from "../../components/CustomInput";
import PrimaryButton from "../../components/PrimaryButton";
import ProfileAvatar from "../../components/ProfileAvatar";
import { useAuth } from "../../context/AuthContext";
import { useProjects } from "../../context/ProjectsContext";
import { taskService } from "../../services/taskService";
import { colors, shadows, STATUS_META } from "../../theme/colors";
import { toIsoDateInput } from "../../utils/formatters";
import { getId } from "../../utils/permissions";

const STATUSES = ["todo", "in_progress", "done"];
const PRIORITIES = ["low", "med", "high"];

export default function TaskFormScreen({ navigation, route }) {
  const { projectId, projectName, task: existing } = route.params;
  const { authenticatedRequest } = useAuth();
  const { projectApi } = useProjects();

  const tasksApi = useMemo(
    () => taskService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [title, setTitle] = useState(existing?.title || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [priority, setPriority] = useState(existing?.priority || "med");
  const [status, setStatus] = useState(existing?.status || "todo");
  const [dueDate, setDueDate] = useState(toIsoDateInput(existing?.dueDate));
  const [labelsInput, setLabelsInput] = useState(
    Array.isArray(existing?.labels) ? existing.labels.join(", ") : ""
  );
  const [assigneeId, setAssigneeId] = useState(getId(existing?.assignee));

  const [members, setMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    projectApi
      .getMembers(projectId)
      .then((data) => {
        if (active) setMembers(data.members || []);
      })
      .catch(() => {
        if (active) setMembers([]);
      })
      .finally(() => {
        if (active) setLoadingMembers(false);
      });
    return () => {
      active = false;
    };
  }, [projectApi, projectId]);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Validation", "Task title is required");
      return;
    }

    const cleanDue = dueDate.trim();
    if (cleanDue && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDue)) {
      Alert.alert("Validation", "Due date must use YYYY-MM-DD format");
      return;
    }

    const labels = labelsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        dueDate: cleanDue || null,
        labels,
        assignee: assigneeId || null,
      };

      if (existing) {
        await tasksApi.updateTask(getId(existing), payload);
      } else {
        await tasksApi.createTask(projectId, payload);
      }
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
        title={existing ? "Edit Task" : "Create Task"}
        subtitle={projectName || "Configure task details"}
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
              label="Task Title *"
              icon="checkbox-outline"
              placeholder="Enter task title"
              value={title}
              onChangeText={setTitle}
            />

            <CustomInput
              label="Description"
              icon="document-text-outline"
              placeholder="Add requirements or acceptance notes"
              value={description}
              onChangeText={setDescription}
              multiline
            />

            <Text style={styles.label}>Priority</Text>
            <View style={styles.optionRow}>
              {PRIORITIES.map((val) => {
                const active = priority === val;
                return (
                  <TouchableOpacity
                    key={val}
                    onPress={() => setPriority(val)}
                    style={[styles.option, active && styles.optionActive]}
                  >
                    <Text
                      style={
                        active ? styles.optionTextActive : styles.optionText
                      }
                    >
                      {val.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Status</Text>
            <View style={styles.optionRow}>
              {STATUSES.map((val) => {
                const active = status === val;
                return (
                  <TouchableOpacity
                    key={val}
                    onPress={() => setStatus(val)}
                    style={[styles.option, active && styles.optionActive]}
                  >
                    <Text
                      style={
                        active ? styles.optionTextActive : styles.optionText
                      }
                    >
                      {STATUS_META[val].label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <CustomInput
              label="Due Date (YYYY-MM-DD)"
              icon="calendar-outline"
              placeholder="e.g., 2026-12-20"
              value={dueDate}
              onChangeText={setDueDate}
              autoCapitalize="none"
            />

            <CustomInput
              label="Labels (comma separated)"
              icon="pricetag-outline"
              placeholder="e.g., mobile, ui, urgent"
              value={labelsInput}
              onChangeText={setLabelsInput}
              autoCapitalize="none"
            />

            <Text style={styles.label}>Assign to Project Member</Text>
            {loadingMembers ? (
              <ActivityIndicator
                color={colors.primary}
                style={{ marginBottom: 16 }}
              />
            ) : (
              <View style={styles.memberList}>
                <TouchableOpacity
                  style={[
                    styles.memberOption,
                    assigneeId === "" && styles.memberOptionActive,
                  ]}
                  onPress={() => setAssigneeId("")}
                >
                  <Text
                    style={
                      assigneeId === ""
                        ? styles.memberNameActive
                        : styles.memberName
                    }
                  >
                    Unassigned
                  </Text>
                </TouchableOpacity>

                {members.map((m) => {
                  const id = getId(m);
                  const active = assigneeId === id;
                  return (
                    <TouchableOpacity
                      key={id}
                      style={[
                        styles.memberOption,
                        active && styles.memberOptionActive,
                      ]}
                      onPress={() => setAssigneeId(id)}
                    >
                      <ProfileAvatar name={m.name} size={30} />
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <Text
                          style={
                            active ? styles.memberNameActive : styles.memberName
                          }
                        >
                          {m.name} ({m.role})
                        </Text>
                        <Text style={styles.memberEmail}>{m.email}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <PrimaryButton
              title={existing ? "Save Changes" : "Create Task"}
              onPress={handleSave}
              loading={saving}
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
  scroll: { padding: 18, paddingBottom: 36, flexGrow: 1 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 8,
  },
  optionRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  option: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  optionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  optionTextActive: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.white,
  },
  memberList: {
    marginBottom: 18,
  },
  memberOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  memberOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  memberName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  memberNameActive: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },
  memberEmail: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});
