"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Building2,
  CheckCircle,
  ChevronDown,
  FileText,
  GraduationCap,
  Headphones,
  LineChart,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";

const FEATURES = [
  {
    icon: BookOpen,
    tone: "bg-brand-700/10 text-brand-700",
    title: "One SOP library",
    body: "Every standard operating procedure for every business unit, in one place and always the current version.",
  },
  {
    icon: PlayCircle,
    tone: "bg-accent-red/10 text-accent-red",
    title: "PDF, video and audio",
    body: "Read procedures page by page, or watch and listen to walkthroughs recorded by your teams.",
  },
  {
    icon: LineChart,
    tone: "bg-brand-700/10 text-brand-700",
    title: "Progress you can see",
    body: "Your place is saved as you read. Managers and HR see who has completed what, by department.",
  },
  {
    icon: Award,
    tone: "bg-accent-red/10 text-accent-red",
    title: "Badges for completion",
    body: "Finish an SOP and earn a badge automatically. HR can also recognise great work with custom badges.",
  },
];

const STEPS = [
  { icon: ShieldCheck, title: "Activate your account", body: "HR sends you an invitation. Set your password from the link in the email." },
  { icon: FileText, title: "Open your department's SOPs", body: "Your dashboard lists the procedures assigned to your department first." },
  { icon: CheckCircle, title: "Read to the end", body: "Progress saves as you go. Reaching the end marks the SOP complete." },
  { icon: Award, title: "Collect your badge", body: "Completion badges appear on your profile for you and your manager to see." },
];

const FAQS = [
  {
    q: "How do I get an Elimu account?",
    a: "Accounts are created by HR. You will receive an activation email with a link to set your password. If you haven't received one, contact your HR team.",
  },
  {
    q: "I forgot my password. What do I do?",
    a: "Use \"Forgot password\" on the sign-in page. We'll email you a 6-digit code that is valid for 10 minutes.",
  },
  {
    q: "Which SOPs do I need to read?",
    a: "Your dashboard shows the SOPs assigned to your department. You can also browse the wider library to learn how other teams work.",
  },
  {
    q: "Who can see my progress?",
    a: "You, your department head and HR. Progress is used to track training and compliance, never shared outside Tamarind Group.",
  },
  {
    q: "Can I use Elimu on my phone?",
    a: "Yes. Elimu works in any modern browser on phones, tablets and computers.",
  },
];

export default function Home() {
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  return (
    <div className="flex min-h-screen flex-col bg-white text-stone-900">
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b border-stone-100 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/logo2.png" alt="Tamarind" width={36} height={23} className="h-7 w-auto object-contain" />
            <span className="leading-none">
              <span className="block text-base font-semibold tracking-tight text-brand-700">TAMARIND</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500">Elimu</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-6 md:flex">
            <a href="#features" className="text-sm text-stone-600 transition-colors hover:text-brand-700">Features</a>
            <a href="#how-it-works" className="text-sm text-stone-600 transition-colors hover:text-brand-700">How it works</a>
            <a href="#faq" className="text-sm text-stone-600 transition-colors hover:text-brand-700">FAQ</a>
          </nav>
          <Link href="/login" className="text-sm font-semibold text-brand-700 transition-colors hover:text-accent-red">
            Sign in
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-stone-100 py-14 lg:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-6 lg:grid-cols-12">
          <div className="flex flex-col items-start lg:col-span-6">
            <span className="mb-4 inline-flex items-center gap-1.5 rounded bg-accent-red/10 px-2.5 py-1 text-xs font-semibold text-accent-red">
              <GraduationCap className="h-3.5 w-3.5" />
              Tamarind Group learning platform
            </span>
            <h1 className="mb-4 text-3xl font-semibold leading-tight tracking-tight text-stone-900 sm:text-4xl">
              Every procedure, every team, <span className="text-brand-700">one place to learn it.</span>
            </h1>
            <p className="mb-7 max-w-xl text-base leading-relaxed text-stone-600">
              Elimu brings Tamarind Group&apos;s standard operating procedures together so every employee can read them,
              every manager can see who has, and every branch works the same way.
            </p>
            <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-800 sm:w-auto"
              >
                Go to the portal
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                className="flex w-full items-center justify-center gap-2 rounded border border-stone-200 bg-stone-50 px-5 py-2.5 text-sm font-semibold text-stone-700 transition-all hover:bg-stone-100 sm:w-auto"
              >
                How it works
              </a>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-6 border-t border-stone-100 pt-6">
              <div>
                <span className="block text-base font-semibold text-brand-700">PDF · Video · Audio</span>
                <span className="text-xs text-stone-500">Learn the way that suits you</span>
              </div>
              <div className="h-8 w-px bg-stone-200" />
              <div>
                <span className="block text-base font-semibold text-accent-red">Saved as you go</span>
                <span className="text-xs text-stone-500">Pick up where you left off</span>
              </div>
              <div className="h-8 w-px bg-stone-200" />
              <div>
                <span className="block text-base font-semibold text-stone-900">By department</span>
                <span className="text-xs text-stone-500">See what your team needs</span>
              </div>
            </div>
          </div>

          {/* Illustrative preview of the portal */}
          <div className="w-full lg:col-span-6" aria-hidden>
            <div className="relative rounded-lg border border-stone-800 bg-stone-950 p-5 shadow-xl">
              <div className="mb-4 flex items-center justify-between border-b border-stone-800 pb-3">
                <div className="flex items-center gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-red-500" />
                  <div className="h-2.5 w-2.5 rounded-full bg-yellow-500" />
                  <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
                  <span className="ml-2 text-xs font-semibold text-stone-400">elimu · my SOPs</span>
                </div>
                <span className="text-xs text-stone-500">Operations</span>
              </div>
              <div className="space-y-3">
                {[
                  { title: "Cash handling at the till", type: "PDF", pct: 100 },
                  { title: "Opening and closing the kitchen", type: "Video", pct: 64 },
                  { title: "Food safety and hygiene", type: "PDF", pct: 30 },
                  { title: "Guest complaints procedure", type: "Audio", pct: 0 },
                ].map((row) => (
                  <div key={row.title} className="rounded border border-stone-800 bg-stone-900 p-3">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="truncate text-sm font-medium text-stone-200">{row.title}</span>
                      <span className="shrink-0 rounded bg-stone-800 px-1.5 py-0.5 text-[10px] font-semibold text-stone-400">{row.type}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-800">
                        <div
                          className={row.pct === 100 ? "h-full rounded-full bg-green-500" : "h-full rounded-full bg-brand-400"}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-14 text-right text-xs tabular-nums text-stone-400">
                        {row.pct === 100 ? "Done" : `${row.pct}%`}
                      </span>
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-3 rounded border border-brand-500/40 bg-brand-700/30 p-3">
                  <Award className="h-5 w-5 text-yellow-400" />
                  <span className="text-sm text-stone-200">Badge earned: Cash handling at the till</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-stone-50/60 py-14">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="mb-2 text-2xl font-semibold tracking-tight text-stone-900">Built for how Tamarind works</h2>
            <p className="text-sm text-stone-500">From the kitchen to head office, everyone follows the same playbook.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, tone, title, body }) => (
              <div key={title} className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded ${tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold text-stone-900">{title}</h3>
                <p className="text-sm leading-relaxed text-stone-500">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex items-start gap-3 rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
              <p className="text-sm text-stone-600"><span className="font-semibold text-stone-900">Departments.</span> SOPs are assigned to the teams that need them, or to everyone.</p>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
              <Bot className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
              <p className="text-sm text-stone-600"><span className="font-semibold text-stone-900">Elimu assistant.</span> Ask a question and get answers drawn from your SOPs.</p>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
              <Headphones className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
              <p className="text-sm text-stone-600"><span className="font-semibold text-stone-900">Learn on the go.</span> Audio and video SOPs work on any phone.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-brand-700 py-14 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 max-w-2xl">
            <h2 className="mb-2 text-2xl font-semibold tracking-tight">How it works</h2>
            <p className="text-sm text-brand-100">Four steps from your first sign-in to your first badge.</p>
          </div>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="rounded-lg border border-white/15 bg-white/5 p-5">
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-semibold text-brand-700">{i + 1}</span>
                  <Icon className="h-5 w-5 text-brand-200" />
                </div>
                <h3 className="mb-1 text-sm font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-brand-100">{body}</p>
              </li>
            ))}
          </ol>
          <Link
            href="/login"
            className="mt-8 inline-flex items-center gap-2 rounded bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
          >
            Sign in to Elimu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-stone-100 bg-stone-50/60 py-14">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="mb-6 text-center text-2xl font-semibold tracking-tight text-stone-900">Questions</h2>
          <div className="space-y-2">
            {FAQS.map((faq, i) => {
              const open = activeFaq === i;
              return (
                <div key={faq.q} className="rounded-lg border border-stone-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setActiveFaq(open ? null : i)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-semibold text-stone-900"
                  >
                    {faq.q}
                    <ChevronDown className={`h-4 w-4 shrink-0 text-stone-400 transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && <p className="px-4 pb-4 text-sm leading-relaxed text-stone-600">{faq.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-stone-100 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 md:flex-row">
          <div className="flex items-center gap-2">
            <Image src="/logo2.png" alt="" width={24} height={15} className="h-4 w-auto object-contain" />
            <span className="text-xs font-semibold text-stone-500">&copy; {new Date().getFullYear()} Tamarind Group · Elimu</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-stone-500">
            <a href="#faq" className="transition-colors hover:text-brand-700">Help</a>
            <Link href="/login" className="transition-colors hover:text-brand-700">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
