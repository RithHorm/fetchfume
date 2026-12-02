import type { Metadata } from "next";
import Link from "next/link";
import { TELEGRAM_CHAT_URL } from "@/config";
import { faqItems } from "@/content/faq";
import { getSettings } from "@/data";
import { FaqList } from "@/components/home/Sections";
import { SectionHeader } from "@/components/SectionHeader";
import { T } from "@/components/T";
import { TelegramIcon } from "@/components/TelegramIcon";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "FAQ",
  description: "Ordering, delivery, payment, decants and clones: answers from FetchFume.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const settings = await getSettings();
  return (
    <>
      <SectionHeader as="h1" title={{ en: "FAQ", km: "សំណួរញឹកញាប់" }} id="faq-title" />
      <div className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6">
        <FaqList items={faqItems(settings)} />
        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <a href={TELEGRAM_CHAT_URL} target="_blank" rel="noopener noreferrer" className="btn">
            <TelegramIcon /> <T k="openOurChat" />
          </a>
          <Link href="/" className="btn-outline"><T k="backToShop" /></Link>
        </div>
      </div>
    </>
  );
}
