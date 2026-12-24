/** What is being uploaded now, and how far it is. */
export default function UploadBar({ text, percent }: { text: string; percent: number }) {
  return (
    <div className="space-y-1.5 rounded border border-brand-100 bg-brand-50 p-3">
      <div className="flex items-center justify-between text-xs font-semibold text-brand-700">
        <span>{text}</span>
        <span>{percent}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-100">
        <div className="h-1.5 rounded-full bg-brand-700 transition-all duration-200" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
