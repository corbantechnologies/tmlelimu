"use client";

import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import CreateSop from "@/forms/sops/CreateSop";

export default function NewSopPage() {
  const goBack = useGoBack("/hr/sops");
  const queryClient = useQueryClient();
  return (
    <FormPage
      title="New SOP"
      description="Add a procedure and attach its PDF, video or audio. Staff choose which format to use."
      backHref="/hr/sops"
      backLabel="SOPs"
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
