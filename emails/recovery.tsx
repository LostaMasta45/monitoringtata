import * as React from "react";
import { AuthEmailLayout, type AuthEmailProps } from "./components/auth-layout";

export default function RecoveryEmail(props: AuthEmailProps) {
  return <AuthEmailLayout kind="recovery" {...props} />;
}
