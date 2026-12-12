"use client";
import { createContext, useContext } from "react";
import { can as canP, type Perm, type Role } from "@/lib/perms";

export type ClientAccess = { role: Role; perms: Perm[]; name: string; assigneeId: string; title: string };

const Ctx = createContext<ClientAccess>({ role: "staff", perms: [], name: "", assigneeId: "", title: "" });

export function AccessProvider({ value, children }: { value: ClientAccess; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccess() {
  const a = useContext(Ctx);
  return { ...a, can: (p: Perm) => canP(a, p), owner: a.role === "owner" };
}
