"use client";

import AuthBrandPanel from "@/components/public/AuthBrandPanel";
import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "react-hot-toast";
import Link from "next/link";
import { Lock, Loader2, Eye, EyeOff, AlertCircle, ArrowRight } from "lucide-react";
import { useFormik } from "formik";
import { activateAccount } from "@/services/accounts";
import Image from "next/image";

export default function ActivateAccount() {
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  const [linkError, setLinkError] = useState<string | null>(null);
  const params = useParams();
  const router = useRouter();

  const uidb64 = params.uidb64 as string;
  const token = params.token as string;

  const formik = useFormik({
    initialValues: {
      password: "",
      password_confirmation: "",
    },
    onSubmit: async (values) => {
      if (values.password !== values.password_confirmation) {
        toast.error("Passwords do not match");
        return;
      }

      setLoading(true);

      try {
        await activateAccount({
          uidb64,
          token,
          password: values.password,
          password_confirmation: values.password_confirmation,
        });

        toast.success("Account activated successfully! You can now log in.");
        router.push("/login");
      } catch (error: any) {
        const data = error.response?.data;
        if (data?.error) {
          // Backend explains why (link already used, invalid or expired).
          setLinkError(data.error);
          toast.error(data.error);
        } else if (data && typeof data === "object" && !data.message) {
          const firstErrorKey = Object.keys(data)[0];
          const firstErrorMsg = data[firstErrorKey];
          toast.error(Array.isArray(firstErrorMsg) ? firstErrorMsg[0] : String(firstErrorMsg));
        } else {
          toast.error(data?.message || "Failed to activate account. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    },
  });

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row font-sans">
      <AuthBrandPanel />

      {/* Right Column: Activate Account Form */}
      <div className="flex-grow md:w-1/2 flex items-center justify-center p-8 bg-stone-50 overflow-y-auto">
        <div className="w-full max-w-md bg-white rounded-lg border border-stone-200 p-8 shadow-sm relative my-8">
          
          {/* Logo Header for Mobile */}
          <div className="flex md:hidden items-center gap-3 mb-6 justify-center">
            <Image src="/logo2.png" alt="Tamarind Logo" width={40} height={40} className="object-contain" />
            <div>
              <span className="font-semibold text-lg text-brand-700 tracking-tight block leading-none">TAMARIND</span>
              <span className="text-[10px] tracking-wider text-stone-500 font-semibold uppercase">Elimu</span>
            </div>
          </div>

          <div className="text-center md:text-left mb-8">
            <h1 className="text-xl font-semibold text-stone-900 mb-2">Activate Account</h1>
            <p className="text-xs font-medium text-stone-500">Set your password to secure and activate your account.</p>
          </div>

          {linkError && (
            <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <div className="flex gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-2">
                  <p>{linkError}</p>
                  <div className="flex flex-wrap gap-4 font-medium">
                    <Link href="/forgot-password" className="text-brand-700 hover:underline">
                      Set password with Forgot password
                    </Link>
                    <Link href="/login" className="text-brand-700 hover:underline">
                      Go to login
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={formik.handleSubmit} className="space-y-6">
            {/* Password Field */}
            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-xs font-semibold text-stone-700">
                New Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.password}
                  placeholder="••••••••"
                  className="w-full bg-white border border-stone-200 focus:border-brand-700 rounded-lg py-3 pl-11 pr-11 text-sm font-medium outline-none transition-all placeholder:text-stone-400"
                />
                <Lock className="absolute left-4 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-stone-400 hover:text-brand-700 transition-colors outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 text-stone-400" />
                  ) : (
                    <Eye className="w-4 h-4 text-stone-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password Field */}
            <div className="flex flex-col gap-2">
              <label htmlFor="password_confirmation" className="text-xs font-semibold text-stone-700">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="password_confirmation"
                  name="password_confirmation"
                  type={showConfirmPassword ? "text" : "password"}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.password_confirmation}
                  placeholder="••••••••"
                  className="w-full bg-white border border-stone-200 focus:border-brand-700 rounded-lg py-3 pl-11 pr-11 text-sm font-medium outline-none transition-all placeholder:text-stone-400"
                />
                <Lock className="absolute left-4 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-3.5 text-stone-400 hover:text-brand-700 transition-colors outline-none"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4 text-stone-400" />
                  ) : (
                    <Eye className="w-4 h-4 text-stone-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-700 hover:bg-brand-800 disabled:opacity-50 disabled:pointer-events-none text-white font-semibold text-sm py-3.5 rounded-lg transition-all shadow-sm flex items-center justify-center gap-2 mt-4"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Activating...
                </>
              ) : (
                <>
                  Activate Account
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}