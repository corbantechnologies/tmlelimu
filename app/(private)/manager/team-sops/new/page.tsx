"use client";

import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import CreateSop from "@/forms/sops/CreateSop";

export default function NewTeamSopPage() {
  const goBack = useGoBack("/manager/team-sops");
  const queryClient = useQueryClient();
  return (
    <FormPage
      title="New SOP"
      description="Add a procedure and attach its PDF, video or audio. Staff choose which format to use."
      backHref="/manager/team-sops"
      backLabel="Team SOPs"
    >
      <CreateSop
        onSuccess={() => {
          queryClient.invalidateQueries();
          goBack();
        }}
      />
    </FormPage>
  );
}
