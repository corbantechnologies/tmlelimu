"use client";

import { useSession } from "next-auth/react";
import { portalRoleOf, type SessionUser } from "@/components/private/PortalShell";
import { useMyAccess } from "./actions";

/** The signed-in person's part of the app and what they may do there. */
export function usePortal() {
  const { data: session } = useSession();
  const { data: access } = useMyAccess();
  const user = { ...(session?.user as SessionUser | undefined), ...access };
  const permissions = user.permissions ?? [];
  return { role: portalRoleOf(user), can: (code: string) => permissions.includes(code) };
}
