import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, MessageSquare, Twitter, CheckCircle2 } from "lucide-react";
import { MarketingPage } from "@/components/MarketingPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useSiteSettings } from "@/hooks/use-site-settings";
import { useServerFn } from "@tanstack/react-start";
import { submitContactMessage } from "@/lib/feedback.functions";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Learnify AI" },
      {
        name: "description",
        content:
          "Get in touch with the Learnify AI team. Sales, support, partnerships, or just say hi.",
      },
      { property: "og:title", content: "Contact — Learnify AI" },
      {
        property: "og:description",
        content: "Reach the Learnify AI team by email, chat, or social.",
      },
    ],
    links: [{ rel: "canonical", href: "https://www.learnifyai.in/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [sending, setSending] = useState(false);
  const [sentDone, setSentDone] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const { data: s } = useSiteSettings();
  const submitMsgFn = useServerFn(submitContactMessage);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }
    setSending(true);
    try {
      await submitMsgFn({
        data: {
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim() || undefined,
          message: message.trim(),
        },
      });
      setSentDone(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      toast.success("Message delivered to Learnify AI Admin & Support — we'll reply within 24 hours.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to send message. Please email support directly.");
    } finally {
      setSending(false);
    }
  };

  return (
    <MarketingPage
      eyebrow="Contact"
      title="Say hello."
      subtitle="Sales, support, partnerships, or just a friendly chat — we read everything."
    >
      <div className="grid md:grid-cols-2 gap-10">
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-border/60 bg-card p-6"
        >
          {sentDone && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Your message was delivered directly to our Admin &amp; Support inbox.</span>
            </div>
          )}
          <div>
            <label className="text-sm font-medium">Name</label>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="mt-1.5"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Email</label>
            <Input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Subject</label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Billing, partnership, feature, or course support"
              className="mt-1.5"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Message</label>
            <Textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help?"
              className="mt-1.5"
            />
          </div>
          <Button type="submit" disabled={sending} className="w-full cursor-pointer">
            {sending ? "Sending…" : "Send message"}
          </Button>
        </form>
        <div className="space-y-5">
          <a
            href={`mailto:${s?.contact_email ?? "support.learnifyai@gmail.com"}`}
            className="flex items-start gap-4 rounded-2xl border border-border/60 bg-card p-5 hover:border-primary/40 transition"
          >
            <Mail className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold">Email us</h3>
              <p className="text-sm text-muted-foreground">
                {s?.contact_email ?? "support.learnifyai@gmail.com"}
              </p>
            </div>
          </a>
          <a
            href={s?.discord_url || "#"}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-4 rounded-2xl border border-border/60 bg-card p-5 hover:border-primary/40 transition"
          >
            <MessageSquare className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold">Join Discord</h3>
              <p className="text-sm text-muted-foreground">
                {s?.discord_label ?? "Chat with the community in real time."}
              </p>
            </div>
          </a>
          <a
            href={s?.twitter_url || "#"}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-4 rounded-2xl border border-border/60 bg-card p-5 hover:border-primary/40 transition"
          >
            <Twitter className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <h3 className="font-semibold">Follow on X</h3>
              <p className="text-sm text-muted-foreground">{s?.twitter_handle ?? "@learnifyai"}</p>
            </div>
          </a>
        </div>
      </div>
    </MarketingPage>
  );
}
