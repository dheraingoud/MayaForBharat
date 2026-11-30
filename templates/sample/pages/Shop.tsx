// Sample storefront page.
import { Button, CartSheet, FAQ, Hero, OrderForm, ProductGrid, SiteFooter, SiteHeader, useCollection, WhatsAppButton, type CartLine } from "@maya/kit";
import { ShoppingBag } from "lucide-react";
import { useState } from "react";

const PRODUCTS = [
  { name: "Chakki Atta", price: 240, unit: "5 kg" },
  { name: "Toor Dal", price: 165, unit: "kg" },
  { name: "Mustard Oil", price: 185, unit: "L" },
  { name: "Basmati Rice", price: 120, unit: "kg" },
];

export default function Shop() {
  const products = useCollection("products", PRODUCTS);
  const orders = useCollection<{ name: string; phone: string; note: string; items: string }>("orders");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);

  const setQuantity = (id: string, quantity: number) =>
    setCart((lines) => lines.map((line) => (line.id === id ? { ...line, quantity } : line)).filter((line) => line.quantity > 0));

  const add = (product: { id: string; name: string; price: number }) =>
    setCart((lines) => lines.some((line) => line.id === product.id)
      ? lines.map((line) => (line.id === product.id ? { ...line, quantity: line.quantity + 1 } : line))
      : [...lines, { id: product.id, name: product.name, price: product.price, quantity: 1 }]);

  const summary = cart.map((line) => `${line.quantity} x ${line.name}`).join(", ");
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <>
      <SiteHeader name="Sharma Kirana" action={<Button onClick={() => setOpen(true)}><ShoppingBag className="size-4" /> Cart ({count})</Button>} />
      <Hero title="Ghar tak taaza ration" subtitle="Order by evening, delivered the next morning in Sitabuldi.">
        <WhatsAppButton phone="9876501234" message="Namaste, mujhe order dena hai" />
      </Hero>
      <ProductGrid title="Aaj ke daam" products={products.items} onAdd={add} />
      <FAQ items={[{ question: "Delivery charge?", answer: "Free above ₹499." }]} />
      <SiteFooter name="Sharma Kirana" address="Sitabuldi, Nagpur" hours="8am to 9pm" />
      <CartSheet open={open} lines={cart} onClose={() => setOpen(false)} onQuantity={setQuantity}>
        {cart.length > 0 && <OrderForm onSubmit={(order) => orders.add({ ...order, items: summary })} />}
      </CartSheet>
    </>
  );
}
