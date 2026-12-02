import type { Metadata } from "next";
import { CartView } from "@/components/client/CartView";
import { T } from "@/components/T";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <h1 className="display mb-8 text-6xl sm:text-8xl"><T k="yourCart" /></h1>
      <CartView />
    </div>
  );
}
