"use client";

import FormPage, { useGoBack } from "@/components/private/FormPage";
import CreateBadge from "@/forms/badges/CreateBadge";

export default function Page() {
  const goBack = useGoBack("/hr/badges");
  return (
    <FormPage title="New badge" description="A custom recognition badge HR can award to staff." backHref="/hr/badges" backLabel="Badges">
      <CreateBadge onSuccess={goBack} />
    </FormPage>
  );
}
