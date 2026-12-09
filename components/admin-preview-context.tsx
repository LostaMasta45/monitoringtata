"use client";

import { createContext, useContext, type ReactNode } from "react";

const AdminPreviewContext = createContext<string | null>(null);

export function AdminPreviewProvider({
  children,
  prefix = "/cobaadmin",
  variant = "graphite-amber",
}: {
  children: ReactNode;
  prefix?: string;
  variant?: string;
}) {
  return (
    <AdminPreviewContext.Provider value={prefix}>
      <div data-admin-preview={variant}>{children}</div>
    </AdminPreviewContext.Provider>
  );
}

export function useAdminPreviewPath() {
  const prefix = useContext(AdminPreviewContext);
  return (path: string) => (prefix ? path.replace(/^\/w\//, `${prefix}/`) : path);
}
