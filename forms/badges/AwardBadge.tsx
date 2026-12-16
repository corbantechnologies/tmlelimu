"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";

import { useFetchBadges } from "@/hooks/badges/actions";
import { useFetchEmployees } from "@/hooks/accounts/actions";
import { useFetchAuthSops } from "@/hooks/sops/actions";
import { awardSOPBadge } from "@/services/sopbadges";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AwardBadge({ onSuccess }: { onSuccess: () => void }) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();

  const { data: badges } = useFetchBadges("custom");
  const { data: employees } = useFetchEmployees();
  const { data: sopsData } = useFetchAuthSops({ page_size: 100 });

  const [badgeRef, setBadgeRef] = useState("");
  const [userRef, setUserRef] = useState("");
  const [sopRef, setSopRef] = useState("__none__");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const activeCustomBadges = (badges || []).filter((b) => b.is_active);
  const activeEmployees = (employees || []).filter(
    (u) => u.is_active && !u.is_deleted
  );
  const sops = sopsData?.results || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!badgeRef || !userRef) {
      toast.error("Please select both a badge and an employee");
      return;
    }

    setSubmitting(true);
    try {
      await awardSOPBadge(
        {
          badge_reference: badgeRef,
          user_reference: userRef,
          sop_reference: sopRef === "__none__" ? null : sopRef,
          reason: reason.trim(),
        },
        headers
      );
      queryClient.invalidateQueries({ queryKey: ["sopbadges"] });
      toast.success("Badge awarded successfully");
      onSuccess();
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.non_field_errors?.[0] ||
        error?.response?.data?.detail ||
        "Failed to award badge";
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label className="text-stone-700">Select Custom Badge</Label>
        <Select value={badgeRef} onValueChange={setBadgeRef}>
          <SelectTrigger className="w-full border-stone-200">
            <SelectValue placeholder="Choose a badge..." />
          </SelectTrigger>
          <SelectContent>
            {activeCustomBadges.length === 0 ? (
              <div className="p-2 text-xs text-stone-500">
                No custom badges created yet.
              </div>
            ) : (
              activeCustomBadges.map((b) => (
                <SelectItem key={b.reference} value={b.reference}>
                  {b.name}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-stone-700">Recipient Employee</Label>
        <Select value={userRef} onValueChange={setUserRef}>
          <SelectTrigger className="w-full border-stone-200">
            <SelectValue placeholder="Choose an employee..." />
          </SelectTrigger>
          <SelectContent>
            {activeEmployees.map((emp) => (
              <SelectItem key={emp.reference} value={emp.reference}>
                {emp.first_name} {emp.last_name} ({emp.email})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-stone-700">Linked SOP (Optional)</Label>
        <Select value={sopRef} onValueChange={setSopRef}>
          <SelectTrigger className="w-full border-stone-200">
            <SelectValue placeholder="General recognition (no specific SOP)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">
              None — General Achievement
            </SelectItem>
            {sops.map((s) => (
              <SelectItem key={s.reference} value={s.reference}>
                {s.title} ({s.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="award-reason" className="text-stone-700">
          Reason / Note
        </Label>
        <Textarea
          id="award-reason"
          placeholder="e.g. Led the 2026 revision of the Kitchen Hygiene SOP."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          className="resize-none border-stone-200 focus-visible:ring-brand-700"
        />
      </div>

      <Button
        type="submit"
        disabled={submitting || activeCustomBadges.length === 0}
        className="w-full bg-brand-700 hover:bg-brand-800 text-white"
      >
        {submitting ? "Awarding..." : "Award Badge"}
      </Button>
    </form>
  );
}
