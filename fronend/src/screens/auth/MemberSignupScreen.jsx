import React from "react";
import RoleSignupForm from "./RoleSignupForm";

export default function MemberSignupScreen(props) {
  return <RoleSignupForm {...props} role="member" />;
}
