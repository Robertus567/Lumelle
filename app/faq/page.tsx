import { titled } from "@/lib/i18n-server";
import { PublicHeader, PublicFooter } from "@/components/public/PublicHeader";
import { FaqView } from "@/components/public/FaqView";

export const generateMetadata = titled("FAQ & Asisten", "FAQ & Assistant", [
  "Pertanyaan yang sering ditanyakan tentang Lumelle, plus asisten yang siap menjawab pertanyaanmu.",
  "Frequently asked questions about Lumelle, plus an assistant ready to answer your questions.",
]);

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
