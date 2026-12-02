import Link from "next/link";
import { T } from "@/components/T";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-7xl font-extrabold">404</p>
      <h1 className="mt-6 text-2xl font-extrabold"><T k="notFoundTitle" /></h1>
      <p className="mt-2 text-sm text-neutral-600"><T k="notFoundText" /></p>
      <Link href="/" className="btn mt-8"><T k="backToShop" /></Link>
    </div>
  );
}
