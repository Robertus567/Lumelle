import type { Metadata } from "next";
import { PublicHeader, PublicFooter } from "@/components/public/PublicHeader";
import { FaqView } from "@/components/public/FaqView";

export const metadata: Metadata = {
  title: "FAQ & Asisten",
  description: "Pertanyaan yang sering ditanyakan tentang Lumelle, plus asisten yang siap menjawab pertanyaanmu.",
};

export default function Faq() {
  return (
    <div className="bg-paper">
      <PublicHeader />
      <main>
        <FaqView />
      </main>
      <PublicFooter />
    </div>
  );
}
