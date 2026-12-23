"use client";

import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import RoleForm from "@/forms/roles/RoleForm";
import { useFetchRole } from "@/hooks/roles/actions";

export default function EditRolePage() {
  const { reference } = useParams<{ reference: string }>();
  const goBack = useGoBack("/hr/roles");
  const queryClient = useQueryClient();
  const { data: role, isLoading } = useFetchRole(reference);
  return (
    <FormPage
      title={role ? `Edit ${role.name}` : "Edit role"}
      description="Changes apply to everyone who has this role."
      backHref="/hr/roles"
      backLabel="Roles"
      loading={isLoading}
    >
      {role ? (
        <RoleForm
          role={role}
          onSuccess={() => {
            queryClient.invalidateQueries();
            goBack();
          }}
          onCancel={goBack}
        />
      ) : (
        <p className="text-sm text-stone-500">This role doesn&apos;t exist any more.</p>
      )}
    </FormPage>
  );
}
