import { useState } from "react";
import { Bell, CheckCircle2, ChevronRight, Droplets, ReceiptText, Utensils, UserRound, X } from "lucide-react";
import { type Restaurant } from "@/lib/supabase";

type RequestType = "waiter" | "water" | "bill" | "cutlery" | "other";
const options: Array<{ type: RequestType; label: string; detail: string; icon: typeof Bell }> = [
  { type: "waiter", label: "Call a waiter", detail: "I need assistance at my table", icon: UserRound },
  { type: "water", label: "Request water", detail: "Please bring water to my table", icon: Droplets },
  { type: "bill", label: "Request the bill", detail: "I'm ready for my bill", icon: ReceiptText },
  { type: "cutlery", label: "Cutlery / napkins", detail: "I need cutlery or napkins", icon: Utensils },
  { type: "other", label: "Something else", detail: "Send a general assistance request", icon: Bell },
];

export function CallWaiter({ restaurant, tableNumber }: { restaurant: Restaurant; tableNumber: string }) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState<RequestType | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const send = async (requestType: RequestType) => {
    if (!tableNumber) {
      setError("Scan your table QR code first so the team knows where to find you.");
      return;
    }
    setSending(requestType); setError(null); setMessage(null);
    try {
      const response = await fetch("/_rehearsal/api/request-service", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ restaurantSlug: restaurant.slug, tableNumber: Number(tableNumber), requestType }),
      });
      if (!response.ok) throw new Error("Fixture request rejected");
      setMessage((await response.json()).message);
    } catch {
      setError("Synthetic waiter request unavailable. Please try again.");
      return;
    } finally {
      setSending(null);
    }
    window.setTimeout(() => { setOpen(false); setMessage(null); }, 1800);
  };

  return <>
    <button type="button" onClick={() => { setOpen(true); setError(null); }} className="fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-full bg-[#0F172A] px-4 py-3 text-sm font-black text-white shadow-xl shadow-slate-900/20 transition hover:-translate-y-0.5 hover:bg-slate-800 sm:bottom-6 sm:right-6" aria-label="Call a waiter">
      <Bell className="h-4 w-4 text-[#F59E0B]" /> <span className="hidden xs:inline">Call Waiter</span><span className="xs:hidden">Waiter</span>
    </button>
    {open && <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
      <button aria-label="Close service request" className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
      <section className="relative w-full max-w-md rounded-t-[28px] bg-white p-5 shadow-2xl sm:rounded-[28px]">
        <div className="mb-5 flex items-start justify-between gap-4"><div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-black uppercase tracking-[.12em] text-blue-700"><Bell className="h-3.5 w-3.5" /> Table service</div><h2 className="text-xl font-black text-slate-950">How can we help?</h2><p className="mt-1 text-sm text-slate-500">{tableNumber ? `We'll notify the team for Table ${tableNumber}.` : "Scan your table QR first so we know where you are."}</p></div><button onClick={() => setOpen(false)} className="rounded-full bg-slate-100 p-2 text-slate-500"><X className="h-4 w-4" /></button></div>
        {message && <div className="mb-3 flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700"><CheckCircle2 className="h-5 w-5" />{message}</div>}
        {error && <div className="mb-3 rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</div>}
        <div className="space-y-2">{options.map(({ type, label, detail, icon: Icon }) => <button key={type} disabled={!!sending || !tableNumber} onClick={() => send(type)} className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/50 disabled:cursor-not-allowed disabled:opacity-50"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700"><Icon className="h-5 w-5" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-black text-slate-900">{sending === type ? "Notifying team…" : label}</span><span className="block truncate text-xs text-slate-500">{detail}</span></span><ChevronRight className="h-4 w-4 text-slate-400" /></button>)}</div>
      </section>
    </div>}
  </>;
}
