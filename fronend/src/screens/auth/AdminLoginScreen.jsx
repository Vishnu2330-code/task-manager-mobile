import React from "react";
import RoleLoginForm from "./RoleLoginForm";

export default function AdminLoginScreen(props) {
  return <RoleLoginForm {...props} role="admin" />;
}
