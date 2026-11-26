import React from "react";
import RoleLoginForm from "./RoleLoginForm";

export default function MemberLoginScreen(props) {
  return <RoleLoginForm {...props} role="member" />;
}
