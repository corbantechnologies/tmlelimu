"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { errorMessage } from "@/lib/errors";
import { resetMemberPassword, type User } from "@/services/accounts";

/** HR sets a new password for one person. */
export default function ResetPassword({ user, onClose }: { user: User; onClose: () => void }) {
  const headers = useAxiosAuth();
  const [form, setForm] = useState({ password: "", password_confirmation: "" });
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.password_confirmation) return void toast.error("Passwords do not match");
    if (form.password.length < 8) return void toast.error("Password must be at least 8 characters");
    setSaving(true);
    try {
      await resetMemberPassword(user.reference, form, headers);
      toast.success(`Password reset successfully for ${user.first_name}`);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Failed to reset password"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            Set a new password for {user.first_name} {user.last_name}. They can sign in with it straight away.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {(["password", "password_confirmation"] as const).map((field) => (
            <div key={field} className="space-y-1.5">
              <Label htmlFor={field}>{field === "password" ? "New password" : "Confirm password"}</Label>
              <Input
                id={field}
                type="password"
                required
                autoComplete="new-password"
                value={form[field]}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                disabled={saving}
              />
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Reset password"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
