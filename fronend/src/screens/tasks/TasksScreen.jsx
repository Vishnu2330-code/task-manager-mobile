import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useAuth } from "../../context/AuthContext";
import { useDrawer } from "../../context/DrawerContext";
import { useProjects } from "../../context/ProjectsContext";
import { taskService } from "../../services/taskService";

import GradientHeader from "../../components/GradientHeader";
import TaskCard from "../../components/TaskCard";
import LoadingScreen from "../../components/LoadingScreen";
import ErrorState from "../../components/ErrorState";
import EmptyState from "../../components/EmptyState";
import { colors, STATUS_META } from "../../theme/colors";
import {
  getId,
  canManageTasks,
  canUpdateTaskStatus,
} from "../../utils/permissions";

const STATUSES = ["todo", "in_progress", "done"];
const PRIORITIES = ["low", "med", "high"];
const SORTS = [
  { key: "newest", label: "Newest" },
  { key: "dueDate", label: "Due Date" },
  { key: "priority", label: "Priority" },
  { key: "oldest", label: "Oldest" },
];

export default function TasksScreen({ navigation, route }) {
  const { user, authenticatedRequest } = useAuth();
  const { openDrawer, setActiveRoute } = useDrawer();
  const { projects, loading: projectsLoading } = useProjects();

  const api = useMemo(
    () => taskService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [mode, setMode] = useState("project");
  const [selectedId, setSelectedId] = useState(route.params?.projectId || "");
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [tasks, setTasks] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const requestVersion = useRef(0);

  useEffect(() => {
    if (route.params?.projectId) {
      setSelectedId(route.params.projectId);
      setMode("project");
    }
  }, [route.params?.projectId]);

  const activeProjectId = projects.some((p) => getId(p) === selectedId)
    ? selectedId
    : getId(projects[0]);

  const activeProject = projects.find((p) => getId(p) === activeProjectId);
  const canManage = canManageTasks(user);

  const loadTasks = useCallback(
    async (targetPage = 1, append = false) => {
      if (mode === "project" && !activeProjectId) return;

      const version = ++requestVersion.current;
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setError("");
      }

      try {
        const query = {
          page: targetPage,
          limit: 10,
          status: statusFilter,
          priority: priorityFilter,
          search,
          sort: sortBy,
        };

        const result =
          mode === "assigned"
            ? await api.getAssignedToMe(query)
            : await api.getTasks(activeProjectId, query);

        if (version !== requestVersion.current) return;

        setTasks((prev) => {
          if (!append) return result.tasks;
          const seen = new Set(prev.map(getId));
          return [
            ...prev,
            ...result.tasks.filter((t) => !seen.has(getId(t))),
          ];
        });
        setPage(result.page);
        setPages(result.pages);
        setTotal(result.total);
      } catch (err) {
        if (version === requestVersion.current) setError(err.message);
      } finally {
        if (version === requestVersion.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [api, mode, activeProjectId, statusFilter, priorityFilter, search, sortBy]
  );

  useFocusEffect(
    useCallback(() => {
      setActiveRoute("Tasks");
      loadTasks(1, false);
      return () => {
        requestVersion.current += 1;
      };
    }, [loadTasks, setActiveRoute])
  );

  const cycleStatus = async (task) => {
    if (!canUpdateTaskStatus(user, task)) return;
    const next =
      STATUSES[(STATUSES.indexOf(task.status) + 1) % STATUSES.length];
    try {
      await api.updateTask(getId(task), { status: next });
      await loadTasks(1, false);
    } catch (err) {
      Alert.alert("Update Failed", err.message);
    }
  };

  return (
    <View style={styles.root}>
      <GradientHeader
        title="Tasks"
        subtitle={`${total} matching task${total === 1 ? "" : "s"}`}
        leftIcon="menu"
        onLeftPress={openDrawer}
        rightIcon={searchOpen ? "close" : "search"}
        onRightPress={() => {
          if (searchOpen) setSearch("");
          setSearchOpen((prev) => !prev);
        }}
        rightComponent={
          canManage && activeProjectId ? (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() =>
                navigation.navigate("TaskForm", {
                  projectId: activeProjectId,
                  projectName: activeProject?.name,
                })
              }
            >
              <Ionicons name="add" size={20} color={colors.primary} />
            </TouchableOpacity>
          ) : null
        }
      >
        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeBtn, mode === "project" && styles.modeBtnActive]}
            onPress={() => setMode("project")}
          >
            <Text
              style={
                mode === "project" ? styles.modeTextActive : styles.modeText
              }
            >
              By Project
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.modeBtn,
              mode === "assigned" && styles.modeBtnActive,
            ]}
            onPress={() => setMode("assigned")}
          >
            <Text
              style={
                mode === "assigned" ? styles.modeTextActive : styles.modeText
              }
            >
              Assigned to Me
            </Text>
          </TouchableOpacity>
        </View>

        {searchOpen ? (
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search tasks by title or label..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              autoFocus
            />
          </View>
        ) : null}
      </GradientHeader>

      <View style={styles.body}>
        {mode === "project" && projects.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipRow}
          >
            {projects.map((p) => {
              const id = getId(p);
              const active = activeProjectId === id;
              return (
                <TouchableOpacity
                  key={id}
                  onPress={() => setSelectedId(id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={active ? styles.chipTextActive : styles.chipText}
                  >
                    {p.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipRow}
        >
          {["", ...STATUSES].map((val) => {
            const active = statusFilter === val;
            return (
              <TouchableOpacity
                key={`s-${val || "all"}`}
                onPress={() => setStatusFilter(val)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={active ? styles.chipTextActive : styles.chipText}>
                  {val ? STATUS_META[val].label : "All Status"}
                </Text>
              </TouchableOpacity>
            );
          })}

          {["", ...PRIORITIES].map((val) => {
            const active = priorityFilter === val;
            return (
              <TouchableOpacity
                key={`p-${val || "all"}`}
                onPress={() => setPriorityFilter(val)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={active ? styles.chipTextActive : styles.chipText}>
                  {val ? val.toUpperCase() : "All Priority"}
                </Text>
              </TouchableOpacity>
            );
          })}

          {SORTS.map((s) => {
            const active = sortBy === s.key;
            return (
              <TouchableOpacity
                key={`sort-${s.key}`}
                onPress={() => setSortBy(s.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={active ? styles.chipTextActive : styles.chipText}>
                  Sort: {s.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ErrorState message={error} onRetry={() => loadTasks(1, false)} />

        {projectsLoading && projects.length === 0 && mode === "project" ? (
          <LoadingScreen message="Loading projects..." />
        ) : mode === "project" && !activeProjectId ? (
          <EmptyState
            icon="folder-open-outline"
            title="No projects available"
            subtitle="Create or join a project to manage tasks."
          />
        ) : (
          <FlatList
            data={tasks}
            keyExtractor={(item) => getId(item)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 28 }}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={() => loadTasks(1, false)}
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={
              !loading ? (
                <EmptyState
                  icon="checkbox-outline"
                  title="No tasks found"
                  subtitle="Try clearing filters or adding a new task."
                />
              ) : null
            }
            renderItem={({ item }) => (
              <TaskCard
                task={item}
                showProjectName={mode === "assigned"}
                onPress={() =>
                  navigation.navigate("TaskDetails", { taskId: getId(item) })
                }
                onQuickStatusPress={
                  canUpdateTaskStatus(user, item)
                    ? () => cycleStatus(item)
                    : null
                }
              />
            )}
            ListFooterComponent={
              page < pages ? (
                <TouchableOpacity
                  style={styles.loadMoreBtn}
                  disabled={loadingMore}
                  onPress={() => loadTasks(page + 1, true)}
                >
                  <Text style={styles.loadMoreText}>
                    {loadingMore ? "Loading..." : "Load More Tasks"}
                  </Text>
                </TouchableOpacity>
              ) : null
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  modeRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 14,
    padding: 4,
    marginTop: 14,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: "center",
  },
  modeBtnActive: { backgroundColor: colors.white },
  modeText: { color: "rgba(255,255,255,0.9)", fontWeight: "600", fontSize: 13 },
  modeTextActive: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginTop: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, color: colors.textPrimary, fontSize: 14 },
  body: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  chipRow: {
    flexGrow: 0,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  chipTextActive: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  loadMoreBtn: {
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 6,
  },
  loadMoreText: {
    color: colors.white,
    fontWeight: "700",
  },
});
