import React from "react";
import RoleLoginForm from "./RoleLoginForm";

export default function ManagerLoginScreen(props) {
  return <RoleLoginForm {...props} role="manager" />;
}
