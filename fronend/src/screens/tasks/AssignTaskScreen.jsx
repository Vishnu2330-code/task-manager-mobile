import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useProjects } from "../../context/ProjectsContext";
import { taskService } from "../../services/taskService";

import GradientHeader from "../../components/GradientHeader";
import ProfileAvatar from "../../components/ProfileAvatar";
import PrimaryButton from "../../components/PrimaryButton";
import LoadingScreen from "../../components/LoadingScreen";
import ErrorState from "../../components/ErrorState";
import { colors, shadows } from "../../theme/colors";
import { getId } from "../../utils/permissions";

export default function AssignTaskScreen({ navigation, route }) {
  const { taskId, projectId, currentAssigneeId = "", taskTitle } = route.params;
  const { authenticatedRequest } = useAuth();
  const { projectApi } = useProjects();

  const tasksApi = useMemo(
    () => taskService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [members, setMembers] = useState([]);
  const [selectedId, setSelectedId] = useState(currentAssigneeId);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await projectApi.getMembers(projectId);
      setMembers(data.members || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [projectApi, projectId]);

  useFocusEffect(
    useCallback(() => {
      loadMembers();
    }, [loadMembers])
  );

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await tasksApi.updateTask(taskId, { assignee: selectedId || null });
      navigation.goBack();
    } catch (err) {
      Alert.alert("Assignment Failed", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Assign Task"
        subtitle={taskTitle || "Select a project member"}
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
      />

      {loading ? (
        <LoadingScreen message="Loading project members..." />
      ) : (
        <View style={styles.body}>
          <ErrorState message={error} onRetry={loadMembers} />

          <FlatList
            data={[
              {
                _id: "",
                name: "Unassigned",
                email: "Remove current assignee",
                role: "",
              },
              ...members,
            ]}
            keyExtractor={(item) => getId(item) || "unassigned"}
            renderItem={({ item }) => {
              const id = getId(item);
              const active = selectedId === id;
              return (
                <TouchableOpacity
                  style={[
                    styles.card,
                    shadows.soft,
                    active && styles.cardActive,
                  ]}
                  onPress={() => setSelectedId(id)}
                >
                  {id ? (
                    <ProfileAvatar name={item.name} size={40} />
                  ) : (
                    <View style={styles.unassignedIcon}>
                      <Ionicons
                        name="person-remove-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                    </View>
                  )}

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.email}>{item.email}</Text>
                  </View>

                  <Ionicons
                    name={active ? "radio-button-on" : "radio-button-off"}
                    size={22}
                    color={active ? colors.primary : colors.textMuted}
                  />
                </TouchableOpacity>
              );
            }}
          />

          <PrimaryButton
            title="Confirm Assignment"
            onPress={handleConfirm}
            loading={saving}
            icon="checkmark-circle-outline"
            style={{ marginTop: 10 }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, padding: 18 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  cardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  unassignedIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  email: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
