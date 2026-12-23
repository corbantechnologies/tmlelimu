"use client";

import { portalRoleOf } from "@/components/private/PortalShell";
import AuthBrandPanel from "@/components/public/AuthBrandPanel";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { getSession, signIn } from "next-auth/react";
import Link from "next/link";
import { Session, User } from "next-auth";
import { Eye, EyeOff, Loader2, Lock, Mail, AlertCircle, ArrowRight } from "lucide-react";
import { useFormik } from "formik";
import { LoginSchema } from "@/validation";
import Image from "next/image";

interface CustomUser extends User {
  is_employee?: boolean;
  is_manager?: boolean;
  is_trainer?: boolean;
  is_hod?: boolean;
  is_hr?: boolean;
  is_superuser?: boolean;
  workspace?: "hr" | "manager" | "employee";
}

interface CustomSession extends Session {
  user?: CustomUser;
}

export default function Login() {
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const router = useRouter();

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema: LoginSchema,
    onSubmit: async (values) => {
      setLoading(true);

      const response = await signIn("credentials", {
        redirect: false,
        email: values.email,
        password: values.password,
      });

      const session = (await getSession()) as CustomSession | null;

      setLoading(false);

      if (response?.error) {
        toast.error("Invalid email or password");
      } else {
        toast.success("Login successful! Redirecting...");

        router.push(`/${portalRoleOf(session?.user)}/dashboard`);
      }
    },
  });

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row font-sans">
      <AuthBrandPanel />

      {/* Right Column: Login Form */}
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
            <h1 className="text-xl font-semibold text-stone-900 mb-2">Sign in to Elimu</h1>
            <p className="text-xs font-medium text-stone-500">Enter your credentials to access your dashboard</p>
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

            {/* Password Field */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="text-xs font-semibold text-stone-700">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-semibold text-brand-700 hover:text-accent-red transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  value={formik.values.password}
                  placeholder="••••••••"
                  className={`w-full bg-white border ${
                    formik.touched.password && formik.errors.password
                      ? "border-red-500 focus:border-red-500"
                      : "border-stone-200 focus:border-brand-700"
                  } rounded py-3 pl-11 pr-11 text-sm font-medium outline-none transition-all placeholder:text-stone-400`}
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
                <span className="text-[11px] font-semibold text-red-500 flex items-center gap-1 mt-0.5">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {formik.errors.password}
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
                  Authenticating...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Back Link */}
          <div className="mt-8 text-center border-t border-stone-100 pt-6">
            <Link
              href="/"
              className="text-xs font-medium text-stone-500 hover:text-brand-700 transition-colors flex items-center justify-center gap-1"
            >
              ← Back to homepage
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
