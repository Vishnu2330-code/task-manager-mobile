import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const DrawerContext = createContext(null);

export function DrawerProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeRoute, setActiveRoute] = useState("Home");

  const openDrawer = useCallback(() => setIsOpen(true), []);
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  const value = useMemo(
    () => ({
      isOpen,
      activeRoute,
      setActiveRoute,
      openDrawer,
      closeDrawer,
    }),
    [isOpen, activeRoute, openDrawer, closeDrawer]
  );

  return (
    <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>
  );
}

export function useDrawer() {
  const context = useContext(DrawerContext);
  if (!context) {
    throw new Error("useDrawer must be inside DrawerProvider");
  }
  return context;
}
