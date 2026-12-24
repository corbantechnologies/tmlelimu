"use client";

import FormPage from "@/components/private/FormPage";
import UploadManySops from "@/components/sops/UploadManySops";

export default function UploadSopsPage() {
  return (
    <FormPage
      title="Upload many SOPs"
      description="Choose all the files at once. Each file becomes an SOP."
      backHref="/manager/team-sops"
      backLabel="Team SOPs"
      wide
    >
      <UploadManySops listHref="/manager/team-sops" defaultAudience={{ audience: "departments", unit_refs: [], department_refs: [] }} />
    </FormPage>
  );
}
