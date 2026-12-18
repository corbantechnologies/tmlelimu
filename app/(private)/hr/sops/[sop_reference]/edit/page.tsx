"use client";

import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import UpdateSop from "@/forms/sops/UpdateSop";
import { useFetchAuthSop } from "@/hooks/sops/actions";

export default function EditSopPage() {
  const { sop_reference } = useParams();
  const goBack = useGoBack("/hr/sops");
  const queryClient = useQueryClient();
  const { data: sop, isLoading } = useFetchAuthSop(sop_reference as string);

  return (
    <FormPage
      title={sop ? `Edit ${sop.title}` : "Edit SOP"}
      description="Update the details, departments and files for this SOP."
      backHref="/hr/sops"
      backLabel="SOPs"
      loading={isLoading || !sop}
    >
      {sop && (
        <UpdateSop
          sopData={sop}
          onSuccess={() => {
            queryClient.invalidateQueries();
            goBack();
          }}
        />
      )}
    </FormPage>
  );
}
