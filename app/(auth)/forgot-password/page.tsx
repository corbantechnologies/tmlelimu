"use client";

import AuthBrandPanel from "@/components/public/AuthBrandPanel";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFormik } from "formik";
import { toast } from "react-hot-toast";
import Link from "next/link";
import { Mail, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { forgotPassword } from "@/services/accounts";
import { ForgotPasswordSchema } from "@/validation";
import Image from "next/image";

export default function ForgotPassword() {
  const [loading, setLoading] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const router = useRouter();

  const formik = useFormik({
    initialValues: {
      email: "",
    },
    validationSchema: ForgotPasswordSchema,
    onSubmit: async (values) => {
      setLoading(true);
      try {
        await forgotPassword({ email: values.email });
        setIsSuccess(true);
        toast.success("Recovery instructions sent to your email.");
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "An error occurred. Please try again.");
      } finally {
        setLoading(false);
      }
    },
  });

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row font-sans">
      <AuthBrandPanel />

      {/* Right Column: Forgot Password Form */}
      <div className="flex-grow md:w-1/2 flex items-center justify-center p-8 bg-stone-50">
        <div className="w-full max-w-md bg-white rounded-lg border border-stone-200 p-8 shadow-sm relative">
          
          {/* Logo Header for Mobile */}
          <div className="flex md:hidden items-center gap-3 mb-6 justify-center">
            <Image src="/logo2.png" alt="Tamarind Logo" width={40} height={40} className="object-contain" />
            <div>
              <span className="font-semibold text-lg text-brand-700 tracking-tight block leading-none">TAMARIND</span>
              <span className="text-[10px] tracking-wider text-stone-500 font-semibold uppercase">Elimu</span>
            </div>
          </div>

          <div className="text-center md:text-left mb-8">
            <h1 className="text-xl font-semibold text-stone-900 mb-2">Reset Password</h1>
            <p className="text-xs font-medium text-stone-500">Enter your email to receive recovery instructions</p>
          </div>

          {isSuccess ? (
            <div className="flex flex-col items-center justify-center space-y-6">
              <div className="w-20 h-20 bg-brand-100/50 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-brand-700" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-semibold text-stone-900">Check Your Inbox</h3>
                <p className="text-stone-500 text-xs px-4">
                  We've sent password reset instructions to <span className="font-semibold text-stone-700">{formik.values.email}</span>. Please check your spam folder if it doesn't arrive within 5 minutes.
                </p>
              </div>
              <button
                onClick={() => router.push("/reset-password")}
                className="w-full bg-brand-700 hover:bg-brand-800 text-white font-semibold text-sm py-3.5 rounded transition-all shadow-md mt-4"
              >
                Enter Reset Code
              </button>
            </div>
          ) : (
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
                    } rounded py-3 pl-11 pr-4 text-sm font-medium outline-none transition-all placeholder:text-stone-400`}
                  />
                  <Mail className="absolute left-4 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
                </div>
                {formik.touched.email && formik.errors.email ? (
                  <span className="text-[11px] font-semibold text-red-500 flex items-center gap-1 mt-0.5">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {formik.errors.email}
                  </span>
                ) : null}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-700 hover:bg-brand-800 disabled:opacity-50 disabled:pointer-events-none text-white font-semibold text-sm py-3.5 rounded transition-all shadow-sm flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Send Recovery Link"
                )}
              </button>
            </form>
          )}

          {/* Back Link */}
          <div className="mt-8 text-center border-t border-stone-100 pt-6">
            <Link
              href="/login"
              className="text-xs font-medium text-stone-500 hover:text-brand-700 transition-colors flex items-center justify-center gap-1 group"
            >
              <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
              Back to Login
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}