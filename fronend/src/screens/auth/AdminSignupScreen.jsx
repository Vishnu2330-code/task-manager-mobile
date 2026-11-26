import React from "react";
import RoleSignupForm from "./RoleSignupForm";

export default function AdminSignupScreen(props) {
  return <RoleSignupForm {...props} role="admin" />;
}
