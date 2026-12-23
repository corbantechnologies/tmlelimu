"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import CreateSop from "@/forms/sops/CreateSop";

function NewSopForm() {
  const params = useSearchParams();
  const unit = params.get("unit");
  const department = params.get("department");
  const goBack = useGoBack("/manager/team-sops");
  const queryClient = useQueryClient();
  const defaultAudience = unit
    ? { audience: "units" as const, unit_refs: [unit] }
    : department
      ? { audience: "departments" as const, department_refs: [department] }
      : undefined;
  return (
    <CreateSop
      defaultAudience={defaultAudience}
      onSuccess={() => {
        queryClient.invalidateQueries();
        goBack();
      }}
    />
  );
}

export default function NewTeamSopPage() {
  return (
    <FormPage
      title="New SOP"
      description="Add a procedure, choose who it is for, and attach its PDF, video or audio."
      backHref="/manager/team-sops"
      backLabel="Team SOPs"
    >
      <Suspense>
        <NewSopForm />
      </Suspense>
    </FormPage>
  );
}
