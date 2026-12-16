"use client";

import { useState } from "react";
import { Formik, Form } from "formik";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { CreateSopSchema } from "@/validation";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { createSops } from "@/services/sops";
import { createSOPAsset, AssetType } from "@/services/sopassets";
import { FilePicker } from "@/components/ui/file-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { useFetchDepartments } from "@/hooks/departments/actions";
import { Building2, Search, FileText, Video, Headphones } from "lucide-react";

export default function CreateSop({ onSuccess }: { onSuccess: () => void }) {
  const [fileError, setFileError] = useState("");
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [deptSearch, setDeptSearch] = useState("");
  const { data: departments, isLoading: isLoadingDepartments } =
    useFetchDepartments();
  const queryClient = useQueryClient();

  const initialValues = {
    title: "",
    description: "",
    pdfFile: null as File | null,
    videoFile: null as File | null,
    audioFile: null as File | null,
    is_active: true,
    is_all_departments: false,
    department_names: [] as string[],
  };

  const headers = useAxiosAuth();

  const handleSubmit = async (values: typeof initialValues, { setSubmitting }: any) => {
    try {
      const filesToUpload: { type: AssetType; file: File; label: string }[] = [];
      if (values.pdfFile) {
        filesToUpload.push({ type: "pdf", file: values.pdfFile, label: "PDF Document" });
      }
      if (values.videoFile) {
        filesToUpload.push({ type: "video", file: values.videoFile, label: "Video Walkthrough" });
      }
      if (values.audioFile) {
        filesToUpload.push({ type: "audio", file: values.audioFile, label: "Audio Version" });
      }

      if (filesToUpload.length === 0) {
        setFileError("Attach at least one SOP file (PDF, Video, or Audio).");
        return;
      }
      setFileError("");

      setUploadStatus("Creating SOP record...");
      const sopFormData = new FormData();
      sopFormData.append("title", values.title);
      sopFormData.append("description", values.description);
      sopFormData.append("is_active", String(values.is_active));
      sopFormData.append("is_all_departments", String(values.is_all_departments));

      values.department_names.forEach((name: string) => {
        sopFormData.append("department_names", name);
      });

      const createdSop = await createSops(sopFormData, headers);

      for (let i = 0; i < filesToUpload.length; i++) {
        const item = filesToUpload[i];
        setUploadStatus(
          `Uploading ${item.label} (${i + 1} of ${filesToUpload.length})...`
        );
        setUploadProgress(0);

        const assetFormData = new FormData();
        assetFormData.append("sop", createdSop.reference);
        assetFormData.append("asset_type", item.type);
        assetFormData.append("title", item.label);
        assetFormData.append("file", item.file);

        await createSOPAsset(assetFormData, headers, (pct) => {
          setUploadProgress(pct);
        });
      }

      queryClient.invalidateQueries({ queryKey: ["sops"] });
      queryClient.invalidateQueries({ queryKey: ["auth-sops"] });
      queryClient.invalidateQueries({ queryKey: ["account"] });
      toast.success("SOP and media assets created successfully");
      onSuccess();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ||
          error?.response?.data?.title?.[0] ||
          "Failed to create SOP"
      );
    } finally {
      setUploadStatus("");
      setUploadProgress(0);
      setSubmitting(false);
    }
  };

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={CreateSopSchema}
      onSubmit={handleSubmit}
    >
      {({
        values,
        errors,
        touched,
        handleChange,
        handleBlur,
        isSubmitting,
        setFieldValue,
      }) => (
        <Form className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-stone-700">
              Title
            </Label>
            <Input
              id="title"
              name="title"
              type="text"
              placeholder="e.g. Employee Code of Conduct"
              onChange={handleChange}
              onBlur={handleBlur}
              value={values.title}
              className={
                errors.title && touched.title
                  ? "border-red-500 focus-visible:ring-red-500"
                  : "border-stone-200 focus-visible:ring-brand-700"
              }
            />
            {errors.title && touched.title && (
              <p className="text-sm text-red-500">{errors.title}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-stone-700">
              Description
            </Label>
            <Textarea
              id="description"
              name="description"
              placeholder="Brief overview of the SOP..."
              onChange={handleChange}
              onBlur={handleBlur}
              value={values.description}
              rows={3}
              className={`resize-none min-h-[75px] ${
                errors.description && touched.description
                  ? "border-red-500 focus-visible:ring-red-500"
                  : "border-stone-200 focus-visible:ring-brand-700"
              }`}
            />
            {errors.description && touched.description && (
              <p className="text-sm text-red-500">{errors.description}</p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-stone-700">
                SOP Formats (attach one or more)
              </Label>
              <span className="text-[11px] text-stone-400 font-medium">
                PDF, Video, and/or Audio
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="pdfFile"
                  className="text-xs text-stone-600 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-brand-700" /> PDF Document
                </Label>
                <FilePicker
                  id="pdfFile"
                  name="pdfFile"
                  accept=".pdf"
                  placeholder="Upload PDF document"
                  value={values.pdfFile}
                  onChange={(file) => {
                    setFieldValue("pdfFile", file);
                    setFileError("");
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="videoFile"
                    className="text-xs text-stone-600 flex items-center gap-1.5"
                  >
                    <Video className="w-3.5 h-3.5 text-brand-700" /> Video Walkthrough
                  </Label>
                  <FilePicker
                    id="videoFile"
                    name="videoFile"
                    accept=".mp4,.webm,.mov"
                    placeholder="Upload video"
                    value={values.videoFile}
                    onChange={(file) => {
                      setFieldValue("videoFile", file);
                      setFileError("");
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="audioFile"
                    className="text-xs text-stone-600 flex items-center gap-1.5"
                  >
                    <Headphones className="w-3.5 h-3.5 text-brand-700" /> Audio Version
                  </Label>
                  <FilePicker
                    id="audioFile"
                    name="audioFile"
                    accept=".mp3,.wav,.m4a,.ogg,.aac"
                    placeholder="Upload audio"
                    value={values.audioFile}
                    onChange={(file) => {
                      setFieldValue("audioFile", file);
                      setFileError("");
                    }}
                  />
                </div>
              </div>
            </div>

            {fileError && <p className="text-sm text-red-500">{fileError}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-row items-center justify-between rounded border border-stone-200 bg-stone-50 p-3 shadow-sm">
              <div className="space-y-0.5">
                <Label
                  htmlFor="is_active"
                  className="text-sm text-stone-700 font-semibold"
                >
                  Active Status
                </Label>
                <p className="text-[11px] text-stone-500 leading-tight pr-2">
                  Visible to employees immediately.
                </p>
              </div>
              <Switch
                id="is_active"
                checked={values.is_active}
                onCheckedChange={(checked) => setFieldValue("is_active", checked)}
                className="data-[state=checked]:bg-brand-700"
              />
            </div>

            <div className="flex flex-row items-center justify-between rounded border border-stone-200 bg-stone-50 p-3 shadow-sm">
              <div className="space-y-0.5">
                <Label
                  htmlFor="is_all_departments"
                  className="text-sm text-stone-700 font-semibold"
                >
                  All Departments
                </Label>
                <p className="text-[11px] text-stone-500 leading-tight pr-2">
                  Link to all departments automatically.
                </p>
              </div>
              <Switch
                id="is_all_departments"
                checked={values.is_all_departments}
                onCheckedChange={(checked) =>
                  setFieldValue("is_all_departments", checked)
                }
                className="data-[state=checked]:bg-brand-700"
              />
            </div>
          </div>

          {!values.is_all_departments && (
            <div className="space-y-3">
              <Label className="text-stone-700 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-brand-700" />
                Target Departments
              </Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
                <Input
                  type="text"
                  placeholder="Search departments..."
                  className="pl-9 h-9 text-sm focus-visible:ring-brand-700 border-stone-200"
                  value={deptSearch}
                  onChange={(e) => setDeptSearch(e.target.value)}
                />
              </div>
              <div className="max-h-40 overflow-y-auto border border-stone-200 rounded p-2 bg-stone-50/50 space-y-1">
                {isLoadingDepartments ? (
                  <p className="text-sm text-stone-500 p-2 text-center">
                    Loading departments...
                  </p>
                ) : departments && departments.length > 0 ? (
                  departments
                    .filter((d) =>
                      d.name.toLowerCase().includes(deptSearch.toLowerCase())
                    )
                    .map((dept) => (
                      <label
                        key={dept.reference}
                        className="flex items-center space-x-3 p-2 hover:bg-white rounded cursor-pointer transition-colors border border-transparent hover:border-stone-200 shadow-sm hover:shadow"
                      >
                        <Checkbox
                          checked={values.department_names.includes(dept.name)}
                          onCheckedChange={(checked) => {
                            const current = values.department_names;
                            if (checked) {
                              setFieldValue("department_names", [
                                ...current,
                                dept.name,
                              ]);
                            } else {
                              setFieldValue(
                                "department_names",
                                current.filter((name: string) => name !== dept.name)
                              );
                            }
                          }}
                          className="data-[state=checked]:bg-brand-700 data-[state=checked]:border-brand-700"
                        />
                        <span className="text-sm font-medium text-stone-700">
                          {dept.name}
                        </span>
                      </label>
                    ))
                ) : (
                  <p className="text-sm text-stone-500 p-2 text-center">
                    No departments available.
                  </p>
                )}
              </div>
            </div>
          )}

          {uploadStatus && (
            <div className="space-y-1.5 rounded border border-brand-100 bg-brand-50/60 p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-brand-700">
                <span>{uploadStatus}</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-brand-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-brand-700 h-1.5 rounded-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="pt-2">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-brand-700 hover:bg-brand-800 text-white py-2.5 shadow-md transition-all"
            >
              {isSubmitting ? uploadStatus || "Uploading..." : "Upload SOP"}
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
