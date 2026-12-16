"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Award, Sparkles, ShieldCheck, Star, Trophy, Flame } from "lucide-react";

import { createBadge } from "@/services/badges";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const ICON_OPTIONS = [
  { value: "award", label: "Award", Icon: Award },
  { value: "sparkles", label: "Sparkles", Icon: Sparkles },
  { value: "shield", label: "Shield", Icon: ShieldCheck },
  { value: "star", label: "Star", Icon: Star },
  { value: "trophy", label: "Trophy", Icon: Trophy },
  { value: "flame", label: "Flame", Icon: Flame },
];

const COLOR_OPTIONS = [
  { value: "emerald", label: "Emerald", swatch: "bg-brand-600" },
  { value: "amber", label: "Amber", swatch: "bg-amber-500" },
  { value: "blue", label: "Blue", swatch: "bg-blue-600" },
  { value: "purple", label: "Purple", swatch: "bg-purple-600" },
  { value: "rose", label: "Rose", swatch: "bg-rose-600" },
];

export default function CreateBadge({ onSuccess }: { onSuccess: () => void }) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("sparkles");
  const [color, setColor] = useState("amber");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Badge name is required");
      return;
    }

    setSubmitting(true);
    try {
      await createBadge(
        {
          name: name.trim(),
          description: description.trim(),
          icon,
          color,
        },
        headers
      );
      queryClient.invalidateQueries({ queryKey: ["badges"] });
      toast.success("Custom badge created");
      onSuccess();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.name?.[0] ||
          error?.response?.data?.detail ||
          "Failed to create badge"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="badge-name" className="text-stone-700">
          Badge Name
        </Label>
        <Input
          id="badge-name"
          placeholder="e.g. SOP Revision Champion"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border-stone-200 focus-visible:ring-brand-700"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="badge-desc" className="text-stone-700">
          Description
        </Label>
        <Textarea
          id="badge-desc"
          placeholder="What is this badge awarded for?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="resize-none border-stone-200 focus-visible:ring-brand-700"
        />
      </div>

      <div className="space-y-2">
        <Label className="text-stone-700">Emblem Icon</Label>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {ICON_OPTIONS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setIcon(value)}
              className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded border text-[11px] font-medium transition-all ${
                icon === value
                  ? "border-brand-700 bg-brand-50 text-brand-700"
                  : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-stone-700">Accent Color</Label>
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setColor(opt.value)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border text-xs font-medium transition-all ${
                color === opt.value
                  ? "border-brand-700 bg-stone-50 text-stone-900 shadow-sm"
                  : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
              }`}
            >
              <span className={`w-3 h-3 rounded-full ${opt.swatch}`} />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <Button
        type="submit"
        disabled={submitting}
        className="w-full bg-brand-700 hover:bg-brand-800 text-white"
      >
        {submitting ? "Creating..." : "Create Custom Badge"}
      </Button>
    </form>
  );
}
