"use client";

import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import CreateHR from "@/forms/accounts/CreateHR";

export default function Page() {
  const goBack = useGoBack("/hr/employees");
  const queryClient = useQueryClient();
  return (
    <FormPage
      title="New HR account"
      description="HR accounts can manage people, departments, SOPs and badges."
      backHref="/hr/employees"
      backLabel="Employees"
      
    >
      <CreateHR
        onSuccess={() => {
          queryClient.invalidateQueries();
          goBack();
        }}
        onCancel={goBack}
      />
    </FormPage>
  );
}
