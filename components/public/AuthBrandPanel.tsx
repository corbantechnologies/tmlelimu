import Image from "next/image";

/** Navy panel shown beside the sign-in, activation and password forms on wide screens. */
export default function AuthBrandPanel() {
  return (
    <div className="relative hidden items-center justify-center overflow-hidden bg-brand-700 p-10 text-white md:flex md:w-1/2">
      <div className="relative z-10 max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <Image src="/logo2.png" alt="Tamarind" width={44} height={28} className="h-8 w-auto object-contain brightness-0 invert" />
          <div>
            <span className="block text-xl font-semibold leading-none tracking-tight">TAMARIND</span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-white/70">Elimu</span>
          </div>
        </div>
        <h2 className="mb-3 text-2xl font-semibold leading-snug">Every procedure, one place to learn it.</h2>
        <p className="mb-6 text-sm leading-relaxed text-white/80">
          The learning platform for Tamarind Group staff. Read your department&apos;s SOPs, pick up where you left off and earn badges as you complete them.
        </p>
        <div className="space-y-3 border-t border-white/10 pt-4">
          <h4 className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Inside Elimu</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { title: "Employees", body: "Read SOPs and track progress", tone: "text-brand-200" },
              { title: "Managers", body: "See your team's completion", tone: "text-red-300" },
              { title: "HR", body: "Publish SOPs and manage people", tone: "text-amber-300" },
              { title: "Badges", body: "Earned on every completion", tone: "text-green-300" },
            ].map((c) => (
              <div key={c.title} className="flex flex-col gap-0.5 rounded border border-white/10 bg-white/5 p-2.5">
                <span className={`text-xs font-semibold ${c.tone}`}>{c.title}</span>
                <span className="text-[11px] text-white/60">{c.body}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
