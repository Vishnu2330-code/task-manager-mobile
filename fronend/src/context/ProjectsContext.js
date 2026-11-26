import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "./AuthContext";
import { projectService } from "../services/projectService";

const ProjectsContext = createContext(null);

export function ProjectsProvider({ children }) {
  const { authenticatedRequest } = useAuth();

  const api = useMemo(
    () => projectService(authenticatedRequest),
    [authenticatedRequest]
  );

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reloadProjects = useCallback(
    async (search = "", view = "all") => {
      setLoading(true);
      setError("");

      try {
        const data = await api.getProjects(search, view);
        setProjects(data);
        return data;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  useEffect(() => {
    reloadProjects().catch(() => {});
  }, [reloadProjects]);

  const value = useMemo(
    () => ({
      projects,
      loading,
      error,
      reloadProjects,
      projectApi: api,
    }),
    [projects, loading, error, reloadProjects, api]
  );

  return (
    <ProjectsContext.Provider value={value}>
      {children}
    </ProjectsContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectsContext);
  if (!context) {
    throw new Error("useProjects must be inside ProjectsProvider");
  }
  return context;
}
