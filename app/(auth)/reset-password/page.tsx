"use client";

import AuthBrandPanel from "@/components/public/AuthBrandPanel";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFormik } from "formik";
import { toast } from "react-hot-toast";
import Link from "next/link";
import { Lock, ArrowLeft, Loader2, Eye, EyeOff, Hash, Mail, AlertCircle, ArrowRight } from "lucide-react";
import { resetPassword } from "@/services/accounts";
import { ResetPasswordSchema } from "@/validation";
import Image from "next/image";

export default function ResetPassword() {
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const router = useRouter();

  const formik = useFormik({
    initialValues: {
      email: "",
      code: "",
      password: "",
      confirmPassword: "",
    },
    validationSchema: ResetPasswordSchema,
    onSubmit: async (values) => {
      setLoading(true);
      try {
        await resetPassword({
          email: values.email,
          code: values.code,
          password: values.password,
          password_confirmation: values.confirmPassword,
        });
        toast.success("Password reset successfully! You can now log in.");
        router.push("/login");
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Invalid or expired reset code.");
      } finally {
        setLoading(false);
      }
    },
  });

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row font-sans">
      <AuthBrandPanel />

      {/* Right Column: Reset Password Form */}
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
            <h1 className="text-xl font-semibold text-stone-900 mb-2">Create New Password</h1>
            <p className="text-xs font-medium text-stone-500">Enter the code sent to your email and choose a new password.</p>
          </div>

          <form onSubmit={formik.handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-xs font-semibold text-stone-700">
                Email Address
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.email}
                  placeholder="name@tamarind.co.ke"
                  className={`w-full bg-white border ${
                    formik.touched.email && formik.errors.email
                      ? "border-red-500 focus:border-red-500"
                      : "border-stone-200 focus:border-brand-700"
                  } rounded-lg py-3 pl-11 pr-4 text-sm font-medium outline-none transition-all placeholder:text-stone-400`}
                />
                <Mail className="absolute left-4 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
              </div>
              {formik.touched.email && formik.errors.email ? (
                <span className="text-[11px] font-semibold text-red-500 flex items-center gap-1 mt-0.5">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {formik.errors.email as string}
                </span>
              ) : null}
            </div>

            {/* Reset Code Field */}
            <div className="flex flex-col gap-2">
              <label htmlFor="code" className="text-xs font-semibold text-stone-700">
                Reset Code
              </label>
              <div className="relative">
                <input
                  id="code"
                  name="code"
                  type="text"
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.code}
                  placeholder="Enter 6-digit code"
                  className={`w-full bg-white border ${
                    formik.touched.code && formik.errors.code
                      ? "border-red-500 focus:border-red-500"
                      : "border-stone-200 focus:border-brand-700"
                  } rounded-lg py-3 pl-11 pr-4 text-sm font-medium outline-none transition-all placeholder:text-stone-400`}
                />
                <Hash className="absolute left-4 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
              </div>
              {formik.touched.code && formik.errors.code ? (
                <span className="text-[11px] font-semibold text-red-500 flex items-center gap-1 mt-0.5">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {formik.errors.code as string}
                </span>
              ) : null}
            </div>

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
                  className={`w-full bg-white border ${
                    formik.touched.password && formik.errors.password
                      ? "border-red-500 focus:border-red-500"
                      : "border-stone-200 focus:border-brand-700"
                  } rounded-lg py-3 pl-11 pr-11 text-sm font-medium outline-none transition-all placeholder:text-stone-400`}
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
              {formik.touched.password && formik.errors.password ? (
                <span className="text-[11px] font-semibold text-red-500 flex items-start gap-1 mt-0.5 leading-relaxed">
                  <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
                  {formik.errors.password as string}
                </span>
              ) : null}
            </div>

            {/* Confirm Password Field */}
            <div className="flex flex-col gap-2">
              <label htmlFor="confirmPassword" className="text-xs font-semibold text-stone-700">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.confirmPassword}
                  placeholder="••••••••"
                  className={`w-full bg-white border ${
                    formik.touched.confirmPassword && formik.errors.confirmPassword
                      ? "border-red-500 focus:border-red-500"
                      : "border-stone-200 focus:border-brand-700"
                  } rounded-lg py-3 pl-11 pr-11 text-sm font-medium outline-none transition-all placeholder:text-stone-400`}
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
              {formik.touched.confirmPassword && formik.errors.confirmPassword ? (
                <span className="text-[11px] font-semibold text-red-500 flex items-start gap-1 mt-0.5">
                  <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
                  {formik.errors.confirmPassword as string}
                </span>
              ) : null}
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
                  Resetting...
                </>
              ) : (
                <>
                  Reset Password
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Back Link */}
          <div className="mt-8 text-center border-t border-stone-100 pt-6">
            <Link
              href="/login"
              className="text-xs font-medium text-stone-500 hover:text-brand-700 transition-colors flex items-center justify-center gap-1 group"
            >
              <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
              Cancel and return to Login
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}