"use client";

import FormPage from "@/components/private/FormPage";
import UploadManySops from "@/components/sops/UploadManySops";

export default function UploadSopsPage() {
  return (
    <FormPage
      title="Upload many SOPs"
      description="Fill in one SOP, add it to the list, then add the next. Upload them together at the end."
      backHref="/manager/team-sops"
      backLabel="Team SOPs"
    >
      <UploadManySops listHref="/manager/team-sops" />
    </FormPage>
  );
}
