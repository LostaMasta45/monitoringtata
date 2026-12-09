import * as React from "react";
import { AuthEmailLayout, type AuthEmailProps } from "./components/auth-layout";

export default function InviteEmail(props: AuthEmailProps) {
  return <AuthEmailLayout kind="invite" {...props} />;
}
