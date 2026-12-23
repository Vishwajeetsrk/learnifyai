import { createFileRoute, useParams, HeadContent, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ExternalLink, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BlockRenderer } from "@/components/wcms/BlockRenderer";
import { wcmsGetPublicPage } from "@/lib/wcms-public.functions";

export const Route = createFileRoute("/p/$slug")({
  head: ({ loaderData }) => {
    if (!(loaderData as any)?.page) return {};
    const p = (loaderData as any).page;
    return {
      meta: [
        { title: p.meta_title || `${p.title} — Learnify AI` },
        { name: "description", content: p.meta_description || p.description || "" },
        { property: "og:title", content: p.meta_title || p.title },
        { property: "og:description", content: p.meta_description || p.description || "" },
        ...(p.og_image_url ? [{ property: "og:image", content: p.og_image_url }] : []),
      ],
    };
  },
  loader: async ({ params }) => {
    const page = await wcmsGetPublicPage({ data: { slug: params.slug } });
    return { page };
  },
  component: WcmsPage,
});

function WcmsPage() {
  const { slug } = useParams({ from: "/p/$slug" });
  const { page } = Route.useLoaderData() as { page: any };
  const [localPortfolio, setLocalPortfolio] = useState<{
    fullName?: string;
    tagline?: string;
    compiledHtml?: string;
  } | null>(null);

  useEffect(() => {
    if (page || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(`learnify_portfolio_${slug}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && parsed.compiledHtml) {
          setLocalPortfolio(parsed);
        }
      }
    } catch {
      // ignore malformed local cache
    }
  }, [page, slug]);

  if (!page && localPortfolio?.compiledHtml) {
    return (
      <div className="min-h-[100dvh] w-full flex flex-col bg-background">
        <div className="flex items-center justify-between px-4 py-2 border-b bg-card/90 backdrop-blur text-xs">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>{localPortfolio.fullName || slug}</span>
            {localPortfolio.tagline && (
              <span className="hidden sm:inline text-muted-foreground">— {localPortfolio.tagline}</span>
            )}
          </div>
          <Link
            to="/career-studio"
            className="inline-flex items-center gap-1.5 text-primary font-semibold hover:underline"
          >
            Edit in Portfolio Builder <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
        <iframe
          srcDoc={localPortfolio.compiledHtml}
          title={`${localPortfolio.fullName || slug} — Portfolio`}
          className="w-full flex-1 min-h-[calc(100dvh-2.5rem)] border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-popups"
        />
      </div>
    );
  }

  if (!page) {
    return (
      <AppShell>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center space-y-4">
            <h1 className="text-6xl font-black text-muted-foreground/30">404</h1>
            <p className="text-muted-foreground">Page not found or not published yet.</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <HeadContent />
      <article>
        {/* Page Header */}
        <header className="py-12 md:py-16 bg-gradient-to-b from-muted/30 to-transparent">
          <div className="max-w-5xl mx-auto px-6 text-center space-y-3">
            <h1 className="text-3xl md:text-5xl font-bold font-display tracking-tight">
              {page.title}
            </h1>
            {page.description && (
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{page.description}</p>
            )}
          </div>
        </header>

        {/* Rendered Blocks */}
        {page.blocks && page.blocks.length > 0 ? (
          <BlockRenderer blocks={page.blocks} />
        ) : (
          <div className="max-w-5xl mx-auto px-6 py-20 text-center text-muted-foreground">
            <p>This page has no content blocks yet.</p>
          </div>
        )}
      </article>
    </AppShell>
  );
}
