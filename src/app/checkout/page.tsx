import type { Metadata } from "next";
import { Checkout } from "@/components/client/Checkout";
import { T } from "@/components/T";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <h1 className="sr-only"><T k="checkoutTitle" /></h1>
      <Checkout />
    </div>
  );
}
