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
import { isAllSoldOut, isOnSale, priceRows, relatedProducts } from "@/lib/product";
import { AddToCart } from "@/components/client/AddToCart";
import { Badges } from "@/components/Badges";
import { Meter } from "@/components/Meter";
import { ProductCard, type CardProduct } from "@/components/ProductCard";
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

  // Every size with its price, e.g. "10ml $8 / 20ml $13 / Full box 100ml $120".
  const prices = priceRows(product)
    .map((r) => `${r.size === "full" ? `Full box${r.ml ? ` ${r.ml}ml` : ""}` : `${r.size}ml`} ${formatUSD(r.price)}${r.soldOut ? " (sold out)" : ""}`)
    .join(" / ");
  const title = `${product.name}${isOnSale(product) ? " (sale)" : ""}`;
  const description = [
    product.brand,
    product.type === "clone" && product.inspiredBy ? `Inspired by ${product.inspiredBy}` : null,
    prices,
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

  const all = await getProducts();
  const related: CardProduct[] = relatedProducts(product, all, 4).map(({ description: _d, ...rest }) => rest);
  const soldOut = isAllSoldOut(product);
  const hasNotes = product.notes.top.length + product.notes.heart.length + product.notes.base.length > 0;
  const hasDescription = Boolean(product.description.en || product.description.km);
  let n = 0;
  const next = () => String(++n).padStart(2, "0");

  return (
    <article>
      <div className="border-b-[3px] border-black">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <Link href="/#shop" className="press mono inline-flex items-center gap-2 text-xs font-bold uppercase">
            <span aria-hidden>←</span> <T k="backToShop" />
          </Link>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-16 pt-6 sm:px-6 md:grid-cols-2 md:gap-12 md:pt-10">
        <div className="md:sticky md:top-[calc(var(--safe-top)+var(--header-h)+1.5rem)] md:self-start">
          <div className="relative aspect-[4/5] border-[3px] border-black bg-white shadow-[6px_6px_0_#000]">
            <ProductImage photo={product.photo} alt={product.name} sizes="(min-width: 768px) 50vw, 100vw" priority muted={soldOut} />
            <Badges product={product} className="absolute left-0 top-0" />
          </div>
        </div>

        <div className={soldOut ? "text-[var(--muted)]" : ""}>
          {product.brand ? <p className="mono text-xs font-bold uppercase">{product.brand}</p> : null}
          <h1 className="display latin mt-2 text-[13vw] sm:text-7xl lg:text-8xl">{product.name}</h1>
          {product.type === "clone" && product.inspiredBy ? (
            <p className="mt-3 inline-block border-2 border-current px-2 py-1 text-sm font-bold uppercase">
              <T k="inspiredBy" vars={{ name: product.inspiredBy }} />
            </p>
          ) : null}

          <div className="mt-8 border-t-[3px] border-black pt-6 text-black">
            <AddToCart productId={product.id} sizes={product.sizes} />
          </div>

          {hasNotes ? (
            <Section number={next()} title="notes">
              <dl className="border-t-2 border-black">
                <NoteRow title="notesTop" notes={product.notes.top} />
                <NoteRow title="notesHeart" notes={product.notes.heart} />
                <NoteRow title="notesBase" notes={product.notes.base} />
              </dl>
            </Section>
          ) : null}

          {product.longevity || product.projection ? (
            <Section number={next()} title="details">
              <div className="space-y-5">
                {product.longevity ? <Meter label="longevity" kind="longevity" value={product.longevity} /> : null}
                {product.projection ? <Meter label="projection" kind="projection" value={product.projection} /> : null}
              </div>
            </Section>
          ) : null}

          {hasDescription ? (
            <Section number={next()} title="description">
              <p className="whitespace-pre-line text-base leading-relaxed">
                <Bi en={product.description.en || product.description.km} km={product.description.km} />
              </p>
            </Section>
          ) : null}

          <dl className="mt-10 border-y-[3px] border-black text-sm">
            <Attr title="occasions" labels={product.occasions.map((o) => OCCASION_LABELS[o])} />
            <Attr title="scentType" labels={product.scentTypes.map((s) => SCENT_LABELS[s])} />
            <Attr title="weather" labels={product.weather.map((w) => WEATHER_LABELS[w])} />
            <Attr title="time" labels={product.time ? [TIME_LABELS[product.time]] : []} />
            <Attr title="gender" labels={product.gender ? [GENDER_LABELS[product.gender]] : []} />
            <Attr title="type" labels={product.type ? [TYPE_LABELS[product.type]] : []} />
          </dl>
        </div>
      </div>

      {related.length > 0 ? (
        <section aria-labelledby="related-title" className="border-t-[3px] border-black">
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 id="related-title" className="display text-5xl sm:text-7xl"><T k="youMayAlsoLike" /></h2>
              {product.occasions[0] ? (
                <Link href={`/?occasion=${product.occasions.join(",")}#shop`} className="mono shrink-0 pb-1 text-xs font-bold uppercase underline underline-offset-4">
                  <T k="viewAll" /> →
                </Link>
              ) : null}
            </div>
            <ul className="grid-lines grid grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </article>
  );
}

function Section({ number, title, children }: { number: string; title: MessageKey; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 flex items-baseline gap-3 border-b-[3px] border-black pb-2">
        <span className="mono text-xs font-bold" aria-hidden>{number} /</span>
        <span className="text-2xl font-black uppercase"><T k={title} /></span>
      </h2>
      {children}
    </section>
  );
}

function NoteRow({ title, notes }: { title: MessageKey; notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <div className="grid grid-cols-[88px_1fr] items-baseline gap-3 border-b-2 border-black py-3">
      <dt className="mono text-xs font-bold uppercase"><T k={title} /></dt>
      <dd className="text-lg font-extrabold uppercase leading-tight">{notes.join(" / ")}</dd>
    </div>
  );
}

function Attr({ title, labels }: { title: MessageKey; labels: Label[] }) {
  if (labels.length === 0) return null;
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 border-b-2 border-black py-3 last:border-b-0">
      <dt className="mono text-xs font-bold uppercase"><T k={title} /></dt>
      <dd className="font-bold">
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
