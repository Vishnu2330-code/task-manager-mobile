export const colors = {
  primary: "#6C20D8",
  primaryDark: "#39209C",
  primaryLight: "#F2EBFF",
  primarySoft: "#E9DCFF",
  gradient: ["#6C20D8", "#39209C"],

  background: "#F8F7FF",
  white: "#FFFFFF",
  surface: "#FFFFFF",
  border: "#ECE8F6",
  inputBorder: "#DDD6F3",

  textPrimary: "#15152F",
  textSecondary: "#77798E",
  textMuted: "#9A9BB2",

  // Status palette
  todoBg: "#E0F2FE",
  todoFg: "#0284C7",
  inProgressBg: "#FFF7ED",
  inProgressFg: "#EA580C",
  doneBg: "#DCFCE7",
  doneFg: "#16A34A",

  // Priority palette
  highBg: "#FEE2E2",
  highFg: "#DC2626",
  medBg: "#FEF9C3",
  medFg: "#CA8A04",
  lowBg: "#DCFCE7",
  lowFg: "#16A34A",

  // Semantic accents
  danger: "#EF4444",
  dangerLight: "#FEE2E2",
  success: "#16A34A",
  successLight: "#DCFCE7",
  warning: "#F59E0B",
  warningLight: "#FEF3C7",
  info: "#0284C7",
  infoLight: "#E0F2FE",
};

export const STATUS_META = {
  todo: {
    label: "To Do",
    bg: colors.todoBg,
    fg: colors.todoFg,
    dot: "#0284C7",
  },
  in_progress: {
    label: "In Progress",
    bg: colors.inProgressBg,
    fg: colors.inProgressFg,
    dot: "#EA580C",
  },
  done: {
    label: "Completed",
    bg: colors.doneBg,
    fg: colors.doneFg,
    dot: "#16A34A",
  },
};

export const PRIORITY_META = {
  low: {
    label: "Low",
    bg: colors.lowBg,
    fg: colors.lowFg,
  },
  med: {
    label: "Medium",
    bg: colors.medBg,
    fg: colors.medFg,
  },
  high: {
    label: "High",
    bg: colors.highBg,
    fg: colors.highFg,
  },
};

export const shadows = {
  card: {
    shadowColor: "#39209C",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  soft: {
    shadowColor: "#15152F",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
};
