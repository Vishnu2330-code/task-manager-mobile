import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useProjects } from "../../context/ProjectsContext";
import { userService } from "../../services/userService";

import GradientHeader from "../../components/GradientHeader";
import ProfileAvatar from "../../components/ProfileAvatar";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import ConfirmationModal from "../../components/ConfirmationModal";
import { colors, shadows } from "../../theme/colors";
import { canManageProjects, getId } from "../../utils/permissions";

export default function MembersScreen({ navigation, route }) {
  const { projectId, projectName } = route.params;
  const { user, authenticatedRequest } = useAuth();
  const { projectApi, reloadProjects } = useProjects();

  const usersApi = useMemo(
    () => userService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [members, setMembers] = useState([]);
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchText, setSearchText] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const canManage = canManageProjects(user);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await projectApi.getMembers(projectId);
      setOwner(data.owner);
      setMembers(data.members);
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

  const searchUsers = async (text) => {
    setSearchText(text);
    if (!canManage || !text.trim()) {
      setCandidates([]);
      return;
    }

    setSearching(true);
    try {
      const { users } = await usersApi.listUsers({ search: text.trim() });
      const existingIds = new Set(members.map((m) => getId(m)));
      setCandidates(users.filter((u) => !existingIds.has(getId(u))));
    } catch {
      setCandidates([]);
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async (candidate) => {
    setBusyId(getId(candidate));
    try {
      await projectApi.addMember(projectId, { userId: getId(candidate) });
      setSearchText("");
      setCandidates([]);
      await loadMembers();
      reloadProjects().catch(() => {});
    } catch (err) {
      Alert.alert("Add Failed", err.message);
    } finally {
      setBusyId("");
    }
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await projectApi.removeMember(projectId, getId(removeTarget));
      setRemoveTarget(null);
      await loadMembers();
      reloadProjects().catch(() => {});
    } catch (err) {
      Alert.alert("Remove Failed", err.message);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Project Members"
        subtitle={projectName || `${members.length} team members`}
        leftIcon="arrow-back"
        onLeftPress={() => navigation.goBack()}
      />

      <View style={styles.body}>
        <ErrorState message={error} onRetry={loadMembers} />

        {canManage ? (
          <View style={[styles.searchCard, shadows.soft]}>
            <Text style={styles.cardTitle}>Add Team Member</Text>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={colors.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search registered users by name or email..."
                placeholderTextColor={colors.textMuted}
                value={searchText}
                onChangeText={searchUsers}
                autoCapitalize="none"
              />
            </View>

            {searching ? (
              <ActivityIndicator
                color={colors.primary}
                style={{ marginTop: 10 }}
              />
            ) : null}

            {candidates.map((cand) => (
              <View key={getId(cand)} style={styles.candidateRow}>
                <ProfileAvatar name={cand.name} size={34} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.name}>{cand.name}</Text>
                  <Text style={styles.email}>
                    {cand.email} · {cand.role}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => handleAdd(cand)}
                  disabled={busyId === getId(cand)}
                >
                  <Text style={styles.addBtnText}>
                    {busyId === getId(cand) ? "..." : "Add"}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>
          Current Members ({members.length})
        </Text>

        <FlatList
          data={members}
          keyExtractor={(item) => getId(item)}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadMembers}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            !loading ? (
              <EmptyState
                icon="people-outline"
                title="No members yet"
                subtitle="Search and add users above to collaborate."
              />
            ) : null
          }
          renderItem={({ item }) => {
            const isOwner = item.isOwner || getId(item) === getId(owner);
            return (
              <View style={[styles.memberCard, shadows.soft]}>
                <ProfileAvatar name={item.name} size={42} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.email}>{item.email}</Text>
                  <View style={styles.pills}>
                    <View style={styles.rolePill}>
                      <Text style={styles.roleText}>
                        {item.role?.toUpperCase()}
                      </Text>
                    </View>
                    {isOwner ? (
                      <View
                        style={[
                          styles.rolePill,
                          { backgroundColor: "#FEF3C7" },
                        ]}
                      >
                        <Text style={[styles.roleText, { color: "#B45309" }]}>
                          OWNER
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {canManage && !isOwner ? (
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => setRemoveTarget(item)}
                  >
                    <Ionicons
                      name="person-remove-outline"
                      size={18}
                      color={colors.danger}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          }}
        />
      </View>

      <ConfirmationModal
        visible={Boolean(removeTarget)}
        title="Remove Member"
        message={`Remove ${removeTarget?.name} from this project?`}
        confirmText="Remove"
        destructive
        loading={removing}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={confirmRemove}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, padding: 18 },
  searchCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 15,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
  },
  candidateRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  addBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 12,
  },
  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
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
  pills: {
    flexDirection: "row",
    gap: 6,
    marginTop: 6,
  },
  rolePill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  roleText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "700",
  },
  removeBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.dangerLight,
    alignItems: "center",
    justifyContent: "center",
  },
});
