import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SHOP_NAME } from "@/config";
import { getProduct, getProducts } from "@/data";
import { productIdSchema } from "@/data/schemas";
import {
  GENDER_LABELS, OCCASION_LABELS, SCENT_LABELS, TIME_LABELS, TYPE_LABELS, WEATHER_LABELS, type Label,
} from "@/i18n/labels";
import type { MessageKey } from "@/i18n";
import { formatUSD } from "@/lib/format";
import { fromPrice, isOnSale } from "@/lib/product";
import { AddToCart } from "@/components/client/AddToCart";
import { Badges } from "@/components/Badges";
import { Meter } from "@/components/Meter";
import { Price } from "@/components/Price";
import { ProductImage } from "@/components/ProductImage";
import { Bi, L, T } from "@/components/T";

export const revalidate = 300;
// Products added to the Sheet after the build are rendered on first visit, then cached.
export const dynamicParams = true;

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ id: p.id }));
}

async function load(id: string) {
  if (!productIdSchema.safeParse(id).success) return null;
  return getProduct(id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await load(id);
  if (!product) return { title: "Not found" };

  const { price } = fromPrice(product);
  const priceText = `from ${formatUSD(price)}${isOnSale(product) ? " (sale)" : ""}`;
  const title = `${product.name} · ${priceText}`;
  const description = [
    product.brand,
    product.type === "clone" && product.inspiredBy ? `Inspired by ${product.inspiredBy}` : null,
    product.sizes.map((s) => (s.size === "full" ? "Full box" : `${s.size}ml`)).join(" / "),
    product.description.en ? product.description.en.slice(0, 140) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const image = product.photo
    ? { url: `/products/${product.photo}`, alt: product.name }
    : { url: "/og-default.png", width: 1200, height: 630, alt: SHOP_NAME };

  return {
    title,
    description,
    alternates: { canonical: `/product/${product.id}` },
    openGraph: { type: "website", siteName: SHOP_NAME, title, description, url: `/product/${product.id}`, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = await load(id);
  if (!product) notFound();

  const { price, regular } = fromPrice(product);
  const hasNotes = product.notes.top.length + product.notes.heart.length + product.notes.base.length > 0;

  return (
    <article className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6">
      <Link href="/" className="press inline-flex items-center gap-2 py-2 text-xs font-bold">
        <span aria-hidden>←</span> <T k="backToShop" />
      </Link>

      <div className="mt-2 grid gap-8 md:grid-cols-2 md:gap-12">
        <div className="relative -mx-4 aspect-[4/5] overflow-hidden bg-neutral-100 sm:mx-0 md:sticky md:top-24 md:self-start">
          <ProductImage photo={product.photo} alt={product.name} sizes="(min-width: 768px) 50vw, 100vw" priority />
        </div>

        <div>
          <Badges product={product} />
          {product.brand ? <p className="caps mt-4 text-[11px] font-bold text-neutral-500">{product.brand}</p> : null}
          <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
          {product.type === "clone" && product.inspiredBy ? (
            <p className="mt-2 text-sm text-neutral-600"><T k="inspiredBy" vars={{ name: product.inspiredBy }} /></p>
          ) : null}
          <p className="mt-4 text-lg">
            <span className="mr-2 text-sm text-neutral-500"><T k="from" /></span>
            <Price price={price} regular={regular} />
          </p>

          <div className="mt-8 border-t border-black pt-6">
            <AddToCart productId={product.id} sizes={product.sizes} />
          </div>

          {product.description.en || product.description.km ? (
            <Section title="description">
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-neutral-800">
                <Bi en={product.description.en || product.description.km} km={product.description.km} />
              </p>
            </Section>
          ) : null}

          {hasNotes ? (
            <Section title="notes">
              <div className="space-y-4">
                <NoteRow title="notesTop" notes={product.notes.top} />
                <NoteRow title="notesHeart" notes={product.notes.heart} />
                <NoteRow title="notesBase" notes={product.notes.base} />
              </div>
            </Section>
          ) : null}

          {product.longevity || product.projection ? (
            <Section title="details">
              <div className="space-y-5">
                {product.longevity ? <Meter label="longevity" kind="longevity" value={product.longevity} /> : null}
                {product.projection ? <Meter label="projection" kind="projection" value={product.projection} /> : null}
              </div>
            </Section>
          ) : null}

          <dl className="mt-8 divide-y divide-neutral-200 border-y border-black text-sm">
            <Attr title="occasions" labels={product.occasions.map((o) => OCCASION_LABELS[o])} />
            <Attr title="scentType" labels={product.scentTypes.map((s) => SCENT_LABELS[s])} />
            <Attr title="weather" labels={product.weather.map((w) => WEATHER_LABELS[w])} />
            <Attr title="time" labels={product.time ? [TIME_LABELS[product.time]] : []} />
            <Attr title="gender" labels={product.gender ? [GENDER_LABELS[product.gender]] : []} />
            <Attr title="type" labels={product.type ? [TYPE_LABELS[product.type]] : []} />
          </dl>
        </div>
      </div>
    </article>
  );
}

function Section({ title, children }: { title: MessageKey; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="caps mb-4 border-b border-black pb-2 text-[11px] font-bold"><T k={title} /></h2>
      {children}
    </section>
  );
}

function NoteRow({ title, notes }: { title: MessageKey; notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <div className="grid grid-cols-[72px_1fr] items-baseline gap-3">
      <span className="text-xs font-bold text-neutral-500"><T k={title} /></span>
      <ul className="flex flex-wrap gap-1.5">
        {notes.map((n) => (
          <li key={n} className="border border-neutral-300 px-2 py-1 text-xs">{n}</li>
        ))}
      </ul>
    </div>
  );
}

function Attr({ title, labels }: { title: MessageKey; labels: Label[] }) {
  if (labels.length === 0) return null;
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 py-3">
      <dt className="text-xs font-bold text-neutral-500"><T k={title} /></dt>
      <dd>
        {labels.map((l, i) => (
          <span key={l.en}>
            {i > 0 ? ", " : ""}
            <L label={l} />
          </span>
        ))}
      </dd>
    </div>
  );
}
