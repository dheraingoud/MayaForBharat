// MAYA Kit storefront and marketing blocks, ported from HyperUI (MIT) patterns.
import { useState, type FormEvent, type ReactNode } from "react";
import { Button, cx, Dialog, EmptyState, Input, rupees, say, Textarea } from "./ui";

const SECTION = "mx-auto w-full max-w-5xl px-4 py-10";

export function SiteHeader({ name, links = [], action }: { name: string; links?: { label: string; href: string }[]; action?: ReactNode }) {
  return (
    <header className="site-header bg-surface">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <span className="site-header-brand text-lg font-bold">{name}</span>
        <nav className="site-header-links flex gap-4 text-sm text-muted">
          {links.map((link) => <a key={link.href} href={link.href} className="hover:text-brand">{link.label}</a>)}
        </nav>
        {action && <div className="ml-auto">{action}</div>}
      </div>
    </header>
  );
}

export function Hero({ title, subtitle, image, children }: { title: string; subtitle?: string; image?: string; children?: ReactNode }) {
  return (
    <section className={cx(SECTION, "grid items-center gap-8", image && "md:grid-cols-2")}>
      <div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-4 max-w-prose text-lg text-muted">{subtitle}</p>}
        {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
      </div>
      {image && <img src={image} alt="" className="aspect-4/3 w-full rounded-2xl object-cover" />}
    </section>
  );
}

export function FeatureGrid({ title, items }: { title?: string; items: { title: string; description: string; icon?: ReactNode }[] }) {
  return (
    <section className={SECTION}>
      {title && <h2 className="mb-6 text-2xl font-bold">{title}</h2>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article key={item.title} className="rounded-2xl border border-line bg-surface p-5">
            {item.icon && <span className="mb-3 inline-flex rounded-xl bg-brand/10 p-2.5 text-brand">{item.icon}</span>}
            <h3 className="font-semibold">{item.title}</h3>
            <p className="mt-1 text-sm text-muted">{item.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export type Product = { id: string; name: string; price: number; unit?: string; image?: string; soldOut?: boolean; [extra: string]: any };

function ProductPhoto({ product }: { product: Product }) {
  const [broken, setBroken] = useState(false);
  return product.image && !broken
    ? <img src={product.image} alt={product.name} onError={() => setBroken(true)} className="aspect-square w-full object-cover" />
    : <div aria-hidden className="flex aspect-square items-center justify-center bg-brand/10 text-3xl font-bold text-brand">{product.name.slice(0, 1)}</div>;
}

export function ProductGrid({ title, products, onAdd, addLabel = say("Add", "जोड़ें") }: { title?: string; products: Product[]; onAdd?: (product: Product) => void; addLabel?: string }) {
  return (
    <section className={cx(SECTION, "max-w-6xl [main_&]:max-w-none [main_&]:p-0")}>
      {title && <h2 className="mb-6 text-2xl font-bold">{title}</h2>}
      {products.length === 0 && <EmptyState title={say("No products yet", "अभी कोई सामान नहीं")} />}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <li key={product.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
            <ProductPhoto product={product} />
            <div className="flex flex-1 flex-col gap-2 p-3">
              <h3 className="text-sm font-medium">{product.name}</h3>
              <p className="font-semibold">{rupees(product.price)}{product.unit && <span className="text-sm font-normal text-muted"> / {product.unit}</span>}</p>
              {onAdd && <Button size="sm" className="mt-auto" disabled={product.soldOut} onClick={() => onAdd(product)}>{product.soldOut ? say("Sold out", "खत्म") : addLabel}</Button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export type CartLine = { id: string; name: string; price: number; quantity: number };

export function CartSheet({ open, lines, onClose, onQuantity, children }: { open: boolean; lines: CartLine[]; onClose: () => void; onQuantity: (id: string, quantity: number) => void; children?: ReactNode }) {
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  return (
    <Dialog side open={open} onClose={onClose} title={say("Your cart", "आपकी टोकरी")}>
      {lines.length === 0 ? <EmptyState title={say("Your cart is empty", "टोकरी खाली है")} /> : (
        <ul className="divide-y divide-line">
          {lines.map((line) => (
            <li key={line.id} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium">{line.name}</p>
                <p className="text-sm text-muted">{rupees(line.price)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" aria-label={`${say("Less", "कम")} ${line.name}`} onClick={() => onQuantity(line.id, line.quantity - 1)}>−</Button>
                <span className="w-6 text-center tabular-nums">{line.quantity}</span>
                <Button variant="outline" size="sm" aria-label={`${say("More", "और")} ${line.name}`} onClick={() => onQuantity(line.id, line.quantity + 1)}>+</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex justify-between border-t border-line pt-4 font-semibold">
        <span>{say("Total", "कुल")}</span>
        <span data-testid="cart-total">{rupees(total)}</span>
      </div>
      {children && <div className="mt-4">{children}</div>}
    </Dialog>
  );
}

export type Order = { name: string; phone: string; note: string };

const BLANK: Order = { name: "", phone: "", note: "" };

export function OrderForm({ onSubmit, submitLabel = say("Place order", "ऑर्डर करें"), successMessage = say("Order received. We will call you soon.", "ऑर्डर मिल गया। हम जल्द फ़ोन करेंगे।"), children }: { onSubmit: (order: Order) => unknown; submitLabel?: string; successMessage?: string; children?: ReactNode }) {
  const [order, setOrder] = useState<Order>(BLANK);
  const [errors, setErrors] = useState<Partial<Order>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const set = (key: keyof Order) => (event: { target: { value: string } }) => setOrder({ ...order, [key]: event.target.value });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const clean = { name: order.name.trim(), phone: order.phone.replace(/[\s-]/g, ""), note: order.note.trim() };
    const found: Partial<Order> = {};
    if (!clean.name) found.name = say("Enter your name", "अपना नाम लिखें");
    if (!/^\d{10}$/.test(clean.phone)) found.phone = say("Enter a 10 digit phone number", "10 अंकों का फ़ोन नंबर लिखें");
    setErrors(found);
    if (Object.keys(found).length) return;
    setStatus("sending");
    try {
      await onSubmit(clean);
      setStatus("sent");
      setOrder(BLANK);
    } catch {
      setStatus("failed");
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-3">
      <Input label={say("Name", "नाम")} value={order.name} onChange={set("name")} error={errors.name} autoComplete="name" />
      <Input label={say("Phone", "फ़ोन")} value={order.phone} onChange={set("phone")} error={errors.phone} inputMode="numeric" autoComplete="tel" />
      {children}
      <Textarea label={say("Note", "टिप्पणी")} value={order.note} onChange={set("note")} />
      <Button type="submit" disabled={status === "sending"}>{status === "sending" ? say("Sending…", "भेज रहे हैं…") : submitLabel}</Button>
      {status === "sent" && <p role="status" className="text-sm text-green-700">{successMessage}</p>}
      {status === "failed" && <p role="alert" className="text-sm text-red-600">{say("Could not send. Please try again.", "भेज नहीं पाए। फिर कोशिश करें।")}</p>}
    </form>
  );
}
