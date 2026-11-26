import React from "react";
import RoleSignupForm from "./RoleSignupForm";

export default function ManagerSignupScreen(props) {
  return <RoleSignupForm {...props} role="manager" />;
}
