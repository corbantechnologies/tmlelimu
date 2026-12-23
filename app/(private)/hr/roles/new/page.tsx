"use client";

import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import RoleForm from "@/forms/roles/RoleForm";

export default function NewRolePage() {
  const goBack = useGoBack("/hr/roles");
  const queryClient = useQueryClient();
  return (
    <FormPage title="New role" description="Choose what people with this role can do." backHref="/hr/roles" backLabel="Roles">
      <RoleForm
        onSuccess={() => {
          queryClient.invalidateQueries();
          goBack();
        }}
        onCancel={goBack}
      />
    </FormPage>
  );
}
