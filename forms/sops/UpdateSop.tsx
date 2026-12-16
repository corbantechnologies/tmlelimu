"use client";

import { useState } from "react";
import { Formik, Form } from "formik";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { UpdateSopSchema } from "@/validation";
import { Sops, SopsMinified, updateSops } from "@/services/sops";
import {
  AssetType,
  createSOPAsset,
  deleteSOPAsset,
  SOPAsset,
} from "@/services/sopassets";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { FilePicker } from "@/components/ui/file-picker";
import { Checkbox } from "@/components/ui/checkbox";
import { useFetchDepartments } from "@/hooks/departments/actions";
import {
  Building2,
  Search,
  FileText,
  Video,
  Headphones,
  Trash2,
} from "lucide-react";

function AssetIcon({ type }: { type: AssetType }) {
  if (type === "video") return <Video className="w-4 h-4 text-blue-600" />;
  if (type === "audio") return <Headphones className="w-4 h-4 text-amber-600" />;
  return <FileText className="w-4 h-4 text-brand-700" />;
}

export default function UpdateSop({
  sopData,
  onSuccess,
}: {
  sopData: Sops | SopsMinified;
  onSuccess: () => void;
}) {
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deptSearch, setDeptSearch] = useState("");
  const [existingAssets, setExistingAssets] = useState<SOPAsset[]>(
    sopData.assets || []
  );
  const [removingAssetRef, setRemovingAssetRef] = useState<string | null>(null);
  const { data: departments, isLoading: isLoadingDepartments } =
    useFetchDepartments();
  const queryClient = useQueryClient();

  const initialValues = {
    title: sopData.title || "",
    description: sopData.description || "",
    pdfFile: null as File | null,
    videoFile: null as File | null,
    audioFile: null as File | null,
    is_active: sopData.is_active !== undefined ? sopData.is_active : true,
    is_all_departments:
      "is_all_departments" in sopData ? sopData.is_all_departments : false,
    department_names:
      "departments" in sopData && Array.isArray(sopData.departments)
        ? sopData.departments.map((d: any) => d.name)
        : ([] as string[]),
  };

  const headers = useAxiosAuth();

  const handleDeleteAsset = async (assetRef: string) => {
    setRemovingAssetRef(assetRef);
    try {
      await deleteSOPAsset(assetRef, headers);
      setExistingAssets((prev) => prev.filter((a) => a.reference !== assetRef));
      queryClient.invalidateQueries({ queryKey: ["sops"] });
      queryClient.invalidateQueries({ queryKey: ["auth-sops"] });
      queryClient.invalidateQueries({ queryKey: ["account"] });
      toast.success("Asset removed");
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Failed to remove asset");
    } finally {
      setRemovingAssetRef(null);
    }
  };

  const handleSubmit = async (
    values: typeof initialValues,
    { setSubmitting }: any
  ) => {
    try {
      setUploadStatus("Updating SOP details...");
      const formData = new FormData();
      formData.append("title", values.title);
      formData.append("description", values.description);
      formData.append("is_active", String(values.is_active));
      formData.append("is_all_departments", String(values.is_all_departments));

      values.department_names.forEach((name: string) => {
        formData.append("department_names", name);
      });

      await updateSops(sopData.reference, formData, headers);

      const newFiles: { type: AssetType; file: File; label: string }[] = [];
      if (values.pdfFile) {
        newFiles.push({
          type: "pdf",
          file: values.pdfFile,
          label: values.pdfFile.name,
        });
      }
      if (values.videoFile) {
        newFiles.push({
          type: "video",
          file: values.videoFile,
          label: values.videoFile.name,
        });
      }
      if (values.audioFile) {
        newFiles.push({
          type: "audio",
          file: values.audioFile,
          label: values.audioFile.name,
        });
      }

      for (let i = 0; i < newFiles.length; i++) {
        const item = newFiles[i];
        setUploadStatus(
          `Uploading ${item.type.toUpperCase()} (${i + 1} of ${newFiles.length})...`
        );
        setUploadProgress(0);
        const assetFormData = new FormData();
        assetFormData.append("sop", sopData.reference);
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
      toast.success("SOP updated successfully");
      onSuccess();
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Failed to update SOP");
    } finally {
      setUploadStatus("");
      setUploadProgress(0);
      setSubmitting(false);
    }
  };

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={UpdateSopSchema}
      onSubmit={handleSubmit}
      enableReinitialize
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

          {existingAssets.length > 0 && (
            <div className="space-y-2">
              <Label className="text-stone-700 text-xs uppercase tracking-wider font-semibold">
                Attached Formats ({existingAssets.length})
              </Label>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {existingAssets.map((asset) => (
                  <div
                    key={asset.reference}
                    className="flex items-center justify-between gap-2 rounded border border-stone-200 bg-stone-50 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AssetIcon type={asset.asset_type} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-stone-800 truncate">
                          {asset.title || asset.code}
                        </p>
                        <p className="text-[10px] text-stone-500 uppercase tracking-wider">
                          {asset.asset_type}
                          {asset.asset_type === "pdf" && asset.total_pages > 0
                            ? ` • ${asset.total_pages} pages`
                            : asset.duration_seconds > 0
                            ? ` • ${Math.floor(asset.duration_seconds / 60)}m ${
                                asset.duration_seconds % 60
                              }s`
                            : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant="outline"
                        className="text-[10px] uppercase bg-white"
                      >
                        {asset.asset_type}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => handleDeleteAsset(asset.reference)}
                        disabled={removingAssetRef === asset.reference}
                        className="p-1 text-stone-400 hover:text-red-600 transition-colors disabled:opacity-50"
                        title="Remove asset"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <Label className="text-stone-700">
              Add Additional Formats (Optional)
            </Label>
            <div className="grid grid-cols-1 gap-3">
              <FilePicker
                id="pdfFile"
                name="pdfFile"
                accept=".pdf"
                placeholder="Add PDF document"
                value={values.pdfFile}
                onChange={(file) => setFieldValue("pdfFile", file)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FilePicker
                  id="videoFile"
                  name="videoFile"
                  accept=".mp4,.webm,.mov"
                  placeholder="Add Video"
                  value={values.videoFile}
                  onChange={(file) => setFieldValue("videoFile", file)}
                />
                <FilePicker
                  id="audioFile"
                  name="audioFile"
                  accept=".mp3,.wav,.m4a,.ogg,.aac"
                  placeholder="Add Audio"
                  value={values.audioFile}
                  onChange={(file) => setFieldValue("audioFile", file)}
                />
              </div>
            </div>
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
              {isSubmitting ? uploadStatus || "Updating..." : "Update SOP"}
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  );
}
