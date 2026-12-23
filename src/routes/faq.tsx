import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FaqDrawer, DEFAULT_LEARNIFY_CARDS, type FaqCard } from "@/components/ui/faq-drawer";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getPublicFaqs } from "@/lib/admin-content.functions";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Learnify AI" },
      {
        name: "description",
        content:
          "Answers to the most common questions about Learnify AI: certificates, courses, billing, and more.",
      },
      { property: "og:title", content: "FAQ — Learnify AI" },
      { property: "og:description", content: "Answers to common questions about Learnify AI." },
    ],
    links: [{ rel: "canonical", href: "https://www.learnifyai.in/faq" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: DEFAULT_LEARNIFY_CARDS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.a,
            },
          })),
        }),
      },
    ],
  }),
  component: FaqPage,
});

function FaqPage() {
  const fetchFaqs = useServerFn(getPublicFaqs);
  const { data: dbFaqs } = useQuery({
    queryKey: ["public-faqs"],
    queryFn: () => fetchFaqs(),
    staleTime: 30_000,
  });

  const liveCards: readonly FaqCard[] =
    dbFaqs && dbFaqs.length > 0
      ? dbFaqs.slice(0, 12).map((f) => ({
          id: f.id,
          tab: f.category || "General",
          q: f.question,
          a: f.answer,
        }))
      : DEFAULT_LEARNIFY_CARDS;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="flex-1 w-full flex items-center justify-center py-6 sm:py-12">
        <FaqDrawer
          label="Knowledge Base"
          title="Frequently asked questions."
          lead="Everything you need to know about Learnify AI courses, tamper-proof credentials, 50+ templates, and creator payouts."
          drawer="Learnify · Q–Z"
          count={Math.max(3, Math.min(12, liveCards.length))}
          open="1"
          single={true}
          finish="auto"
          cards={liveCards}
          askNote="Can't find your answer in the drawer? Our academic council answers within the hour."
          askLabel="Ask Support"
          askHref="mailto:support.learnifyai@gmail.com"
        />
      </main>
      <SiteFooter />
    </div>
  );
}

