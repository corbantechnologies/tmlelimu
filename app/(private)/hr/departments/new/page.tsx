"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useQueryClient } from "@tanstack/react-query";
import FormPage, { useGoBack } from "@/components/private/FormPage";
import CreateDepartment from "@/forms/departments/CreateDepartment";

function NewDepartmentForm() {
  const params = useSearchParams();
  const unit = params.get("unit") ?? undefined;
  const back = unit ? "/hr/organisation" : "/hr/departments";
  const goBack = useGoBack(back);
  const queryClient = useQueryClient();
  return (
    <CreateDepartment
      defaultUnit={unit}
      onSuccess={() => {
        queryClient.invalidateQueries();
        goBack();
      }}
      onCancel={goBack}
    />
  );
}

export default function NewDepartmentPage() {
  return (
    <FormPage
      title="New department"
      description="Departments sit inside a unit, for example Gamer inside GKC."
      backHref="/hr/departments"
      backLabel="Departments"
    >
      <Suspense>
        <NewDepartmentForm />
      </Suspense>
    </FormPage>
  );
}
