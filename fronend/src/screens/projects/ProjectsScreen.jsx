import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useDrawer } from "../../context/DrawerContext";
import { useProjects } from "../../context/ProjectsContext";

import GradientHeader from "../../components/GradientHeader";
import ProjectCard from "../../components/ProjectCard";
import LoadingScreen from "../../components/LoadingScreen";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import ConfirmationModal from "../../components/ConfirmationModal";
import { colors, shadows } from "../../theme/colors";
import {
  canManageProjects,
  canEditProject,
  canDeleteProject,
  getId,
} from "../../utils/permissions";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "mine", label: "My Projects" },
  { key: "archived", label: "Archived" },
];

export default function ProjectsScreen({ navigation }) {
  const { user } = useAuth();
  const { openDrawer, setActiveRoute } = useDrawer();
  const { projects, loading, error, reloadProjects, projectApi } =
    useProjects();

  const [viewFilter, setViewFilter] = useState("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [menuProject, setMenuProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canCreate = canManageProjects(user);

  useFocusEffect(
    useCallback(() => {
      setActiveRoute("Projects");
      reloadProjects(search, viewFilter).catch(() => {});
    }, [reloadProjects, search, viewFilter, setActiveRoute])
  );

  const handleToggleArchive = async (project) => {
    setMenuProject(null);
    try {
      await projectApi.updateProject(getId(project), {
        archived: !project.archived,
      });
      await reloadProjects(search, viewFilter);
    } catch (err) {
      Alert.alert("Update Failed", err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectApi.deleteProject(getId(deleteTarget));
      setDeleteTarget(null);
      await reloadProjects(search, viewFilter);
    } catch (err) {
      Alert.alert("Delete Failed", err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Projects"
        subtitle={`${projects.length} accessible workspace${projects.length === 1 ? "" : "s"}`}
        leftIcon="menu"
        onLeftPress={openDrawer}
        rightIcon={searchOpen ? "close" : "search"}
        onRightPress={() => {
          if (searchOpen) setSearch("");
          setSearchOpen((prev) => !prev);
        }}
        rightComponent={
          canCreate ? (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigation.navigate("ProjectForm")}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={20} color={colors.primary} />
            </TouchableOpacity>
          ) : null
        }
      >
        {searchOpen ? (
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search projects..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              autoFocus
            />
          </View>
        ) : null}
      </GradientHeader>

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {FILTERS.map((item) => {
          const active = viewFilter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => setViewFilter(item.key)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text
                style={active ? styles.filterTextActive : styles.filterText}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.content}>
        <ErrorState
          message={error}
          onRetry={() => reloadProjects(search, viewFilter).catch(() => {})}
        />

        {loading && projects.length === 0 ? (
          <LoadingScreen message="Loading projects..." />
        ) : (
          <FlatList
            data={projects}
            keyExtractor={(item) => getId(item)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={() =>
                  reloadProjects(search, viewFilter).catch(() => {})
                }
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="folder-open-outline"
                title={
                  viewFilter === "archived"
                    ? "No archived projects"
                    : "No projects found"
                }
                subtitle={
                  canCreate && viewFilter !== "archived"
                    ? "Tap the + button in the header to create a project."
                    : "Projects matching your filter will appear here."
                }
              />
            }
            renderItem={({ item }) => (
              <ProjectCard
                project={item}
                onPress={() =>
                  navigation.navigate("ProjectDetails", {
                    projectId: getId(item),
                    projectName: item.name,
                  })
                }
                onMenuPress={() => setMenuProject(item)}
              />
            )}
          />
        )}
      </View>

      {/* Three-Dot Action Menu Modal */}
      <Modal
        visible={Boolean(menuProject)}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuProject(null)}
      >
        <TouchableOpacity
          style={styles.sheetBackdrop}
          activeOpacity={1}
          onPress={() => setMenuProject(null)}
        >
          <View style={[styles.sheetCard, shadows.card]}>
            <Text style={styles.sheetTitle} numberOfLines={1}>
              {menuProject?.name}
            </Text>

            <TouchableOpacity
              style={styles.sheetItem}
              onPress={() => {
                const target = menuProject;
                setMenuProject(null);
                navigation.navigate("ProjectDetails", {
                  projectId: getId(target),
                  projectName: target.name,
                });
              }}
            >
              <Ionicons name="albums-outline" size={20} color={colors.primary} />
              <Text style={styles.sheetItemText}>Open Board & Details</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetItem}
              onPress={() => {
                const target = menuProject;
                setMenuProject(null);
                navigation.navigate("Members", {
                  projectId: getId(target),
                  projectName: target.name,
                });
              }}
            >
              <Ionicons name="people-outline" size={20} color={colors.primary} />
              <Text style={styles.sheetItemText}>Manage Members</Text>
            </TouchableOpacity>

            {menuProject && canEditProject(user, menuProject) ? (
              <>
                <TouchableOpacity
                  style={styles.sheetItem}
                  onPress={() => {
                    const target = menuProject;
                    setMenuProject(null);
                    navigation.navigate("ProjectForm", { project: target });
                  }}
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={styles.sheetItemText}>Edit Project</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sheetItem}
                  onPress={() => handleToggleArchive(menuProject)}
                >
                  <Ionicons
                    name={
                      menuProject.archived
                        ? "arrow-undo-outline"
                        : "archive-outline"
                    }
                    size={20}
                    color="#EA580C"
                  />
                  <Text style={styles.sheetItemText}>
                    {menuProject.archived
                      ? "Unarchive Project"
                      : "Archive Project"}
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}

            {menuProject && canDeleteProject(user, menuProject) ? (
              <TouchableOpacity
                style={[styles.sheetItem, styles.sheetDanger]}
                onPress={() => {
                  const target = menuProject;
                  setMenuProject(null);
                  setDeleteTarget(target);
                }}
              >
                <Ionicons
                  name="trash-outline"
                  size={20}
                  color={colors.danger}
                />
                <Text style={[styles.sheetItemText, { color: colors.danger }]}>
                  Delete Project
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </TouchableOpacity>
      </Modal>

      <ConfirmationModal
        visible={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Delete "${deleteTarget?.name}" and all its tasks? This action cannot be undone.`}
        confirmText="Delete"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginTop: 14,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 10,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    color: colors.textSecondary,
    fontWeight: "600",
    fontSize: 13,
  },
  filterTextActive: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 13,
  },
  content: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(21,21,47,0.45)",
    justifyContent: "flex-end",
    padding: 16,
  },
  sheetCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 18,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.textPrimary,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    gap: 12,
  },
  sheetItemText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  sheetDanger: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 6,
    paddingTop: 14,
  },
});
