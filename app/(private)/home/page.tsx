"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePlaces } from "@/hooks/reports/actions";
import { usePortal } from "@/hooks/roles/usePortal";

/** Where people land after signing in: their places if they run any, otherwise their SOPs. */
export default function HomePage() {
  const router = useRouter();
  const { role } = usePortal();
  const { data: places, isError } = usePlaces();

  useEffect(() => {
    if (places?.length) router.replace("/places");
    else if (places || isError) router.replace(role === "hr" ? "/hr/sops" : "/employee/dashboard");
  }, [places, isError, role, router]);

  return <div aria-busy="true" />;
}
