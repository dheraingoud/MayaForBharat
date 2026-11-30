// MAYA Kit closing sections and contact actions, ported from HyperUI (MIT) patterns.
import type { ReactNode } from "react";
import { cx, rupees, say } from "./ui";

export function FAQ({ title = say("Questions", "सवाल-जवाब"), items }: { title?: string; items: { question: string; answer: string }[] }) {
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-10">
      <h2 className="mb-6 text-2xl font-bold">{title}</h2>
      <div className="grid gap-3">
        {items.map((item) => (
          <details key={item.question} className="group rounded-xl border border-line bg-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-medium">
              {item.question}
              <span aria-hidden className="text-muted transition group-open:rotate-180">⌄</span>
            </summary>
            <p className="px-4 pb-4 text-muted">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function CallToAction({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="rounded-3xl bg-brand/10 px-6 py-10 text-center">
        <h2 className="text-2xl font-bold">{title}</h2>
        {description && <p className="mx-auto mt-2 max-w-prose text-muted">{description}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
      </div>
    </section>
  );
}

export function SiteFooter({ name, address, phone, hours }: { name: string; address?: string; phone?: string; hours?: string }) {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-8 text-sm text-muted">
        <p className="font-semibold text-ink">{name}</p>
        {address && <p>{address}</p>}
        {hours && <p>{hours}</p>}
        {phone && <a href={`tel:${phone}`} className="hover:text-brand">{phone}</a>}
      </div>
    </footer>
  );
}

const LINK = "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition active:scale-[0.98]";

export function WhatsAppButton({ phone, message = "", label = say("Order on WhatsApp", "WhatsApp पर ऑर्डर करें"), className }: { phone: string; message?: string; label?: string; className?: string }) {
  const digits = phone.replace(/\D/g, "");
  const number = digits.length === 10 ? `91${digits}` : digits;
  return (
    <a href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className={cx(LINK, "bg-green-700 text-white hover:bg-green-800", className)}>
      {label}
    </a>
  );
}

export function UpiPayButton({ upiId, payee, amount, label }: { upiId: string; payee: string; amount?: number; label?: string }) {
  const query = new URLSearchParams({ pa: upiId, pn: payee, cu: "INR", ...(amount ? { am: amount.toFixed(2) } : {}) });
  return (
    <a href={`upi://pay?${query}`} className={cx(LINK, "border border-line bg-surface hover:bg-bg")}>
      {label ?? (amount ? say(`Pay ${rupees(amount)} by UPI`, `UPI से ${rupees(amount)} दें`) : say("Pay by UPI", "UPI से भुगतान"))}
    </a>
  );
}
