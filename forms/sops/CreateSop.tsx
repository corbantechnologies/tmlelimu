"use client";

import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import type { AudienceValue } from "@/components/sops/AudiencePicker";
import { Button } from "@/components/ui/button";
import UploadBar from "@/components/sops/UploadBar";
import SopFields from "@/forms/sops/SopFields";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { errorMessage } from "@/lib/errors";
import { checkSop, emptySop, errorsAfter, sendSop, sopErrorsFrom, type SopErrors, type SopProgress } from "@/lib/sop-draft";

export default function CreateSop({
  onSuccess,
  defaultAudience,
}: {
  onSuccess: () => void;
  defaultAudience?: Partial<AudienceValue>;
}) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  const progress = useRef<SopProgress>({ sent: [] });
  const [draft, setDraft] = useState(() => emptySop(defaultAudience));
  const [errors, setErrors] = useState<SopErrors>({});
  const [status, setStatus] = useState<{ text: string; percent: number } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problems = checkSop(draft);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    setStatus({ text: "Creating the SOP", percent: 0 });
    try {
      await sendSop(draft, headers, progress.current, (text, percent) => setStatus({ text, percent }));
      queryClient.invalidateQueries({ queryKey: ["sops"] });
      queryClient.invalidateQueries({ queryKey: ["auth-sops"] });
      queryClient.invalidateQueries({ queryKey: ["account"] });
      toast.success("SOP and media assets created successfully");
      onSuccess();
    } catch (error) {
      setErrors(sopErrorsFrom(error));
      toast.error(errorMessage(error, "Failed to create SOP"));
    } finally {
      setStatus(null);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <fieldset disabled={!!status} className="min-w-0">
        <SopFields
          value={draft}
          errors={errors}
          onChange={(change) => {
            setDraft({ ...draft, ...change });
            setErrors(errorsAfter(errors, change));
          }}
        />
      </fieldset>
      {status && <UploadBar {...status} />}
      <Button type="submit" disabled={!!status} className="w-full">
        {status ? "Uploading..." : "Upload SOP"}
      </Button>
    </form>
  );
}
