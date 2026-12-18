"use client";

import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import CreateEmployeesBulk from "@/forms/accounts/CreateEmployeesBulk";

export default function Page() {
  const goBack = useGoBack("/hr/employees");
  const queryClient = useQueryClient();
  return (
    <FormPage
      title="Add several employees"
      description="Each person gets an email with a link to set their password."
      backHref="/hr/employees"
      backLabel="Employees"
      wide
    >
      <CreateEmployeesBulk
        onSuccess={() => {
          queryClient.invalidateQueries();
          goBack();
        }}
        onCancel={goBack}
      />
    </FormPage>
  );
}
