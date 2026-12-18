"use client";

import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import CreateEmployee from "@/forms/accounts/CreateEmployee";

export default function Page() {
  const goBack = useGoBack("/hr/employees");
  const queryClient = useQueryClient();
  return (
    <FormPage
      title="New employee"
      description="They get an email with a link to set their password."
      backHref="/hr/employees"
      backLabel="Employees"
      
    >
      <CreateEmployee
        onSuccess={() => {
          queryClient.invalidateQueries();
          goBack();
        }}
        onCancel={goBack}
      />
    </FormPage>
  );
}
