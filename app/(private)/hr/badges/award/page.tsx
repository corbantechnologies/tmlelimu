"use client";

import FormPage, { useGoBack } from "@/components/private/FormPage";
import AwardBadge from "@/forms/badges/AwardBadge";

export default function Page() {
  const goBack = useGoBack("/hr/badges");
  return (
    <FormPage title="Award a badge" description="Recognise an employee with one of your custom badges." backHref="/hr/badges" backLabel="Badges">
      <AwardBadge onSuccess={goBack} />
    </FormPage>
  );
}
