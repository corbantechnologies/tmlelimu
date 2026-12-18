"use client";

import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import UpdateDepartment from "@/forms/departments/UpdateDepartment";
import { useFetchAuthDepartment } from "@/hooks/departments/actions";

export default function EditDepartmentPage() {
  const { reference } = useParams();
  const goBack = useGoBack(`/hr/departments/${reference}`);
  const queryClient = useQueryClient();
  const { data: department, isLoading } = useFetchAuthDepartment(reference as string);

  return (
    <FormPage
      title={department ? `Edit ${department.name}` : "Edit department"}
      backHref={`/hr/departments/${reference}`}
      backLabel="Department"
      loading={isLoading || !department}
    >
      {department && (
        <UpdateDepartment
          department={department}
          onSuccess={() => {
            queryClient.invalidateQueries();
            goBack();
          }}
          onCancel={goBack}
        />
      )}
    </FormPage>
  );
}
