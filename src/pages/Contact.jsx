import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Mail, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { applyPageSeo, SITE_URL } from "@/lib/seo";

const EMPTY = { name: "", email: "", subject: "", message: "" };

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(
    () =>
      applyPageSeo({
        title: "Contact UKMarketStore — Help & Support",
        description:
          "Contact UKMarketStore about an order, a listing, a refund or selling. Send us a message and we'll reply by email.",
        canonicalUrl: `${SITE_URL}/contact`,
      }),
    []
  );

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please add your name, email and message.");
      return;
    }
    setSending(true);
    try {
      await base44.entities.ContactMessage.create({
        name: form.name.trim().slice(0, 120),
        email: form.email.trim().slice(0, 200),
        subject: form.subject.trim().slice(0, 200),
        message: form.message.trim().slice(0, 4000),
      });
      setForm(EMPTY);
      setSent(true);
    } catch {
      setError("Couldn't send your message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6 md:pl-24">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <Mail className="w-5 h-5 text-primary" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Contact us</h1>
      </div>
      <p className="text-sm text-muted-foreground mb-6">
        Questions about an order, a listing or selling on UKMarketStore? Send us a message and we'll reply by email.
      </p>

      {sent ? (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto" />
          <p className="font-semibold text-green-800">Message sent</p>
          <p className="text-sm text-green-700">
            Thanks for getting in touch — we'll reply to your email address as soon as we can.
          </p>
          <Button variant="outline" className="rounded-xl mt-2" onClick={() => setSent(false)}>
            Send another message
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <Label htmlFor="contact-name" className="text-xs font-semibold text-muted-foreground mb-1.5 block">
              Your name
            </Label>
            <Input
              id="contact-name"
              value={form.name}
              onChange={update("name")}
              placeholder="First and last name"
              className="h-11 rounded-xl"
            />
          </div>

          <div>
            <Label htmlFor="contact-email" className="text-xs font-semibold text-muted-foreground mb-1.5 block">
              Email address
            </Label>
            <Input
              id="contact-email"
              type="email"
              value={form.email}
              onChange={update("email")}
              placeholder="you@example.com"
              className="h-11 rounded-xl"
            />
          </div>

          <div>
            <Label htmlFor="contact-subject" className="text-xs font-semibold text-muted-foreground mb-1.5 block">
              Subject (optional)
            </Label>
            <Input
              id="contact-subject"
              value={form.subject}
              onChange={update("subject")}
              placeholder="e.g. Question about my order"
              className="h-11 rounded-xl"
            />
          </div>

          <div>
            <Label htmlFor="contact-message" className="text-xs font-semibold text-muted-foreground mb-1.5 block">
              Message
            </Label>
            <Textarea
              id="contact-message"
              value={form.message}
              onChange={update("message")}
              placeholder="How can we help?"
              rows={6}
              maxLength={4000}
              className="rounded-xl resize-none"
            />
          </div>

          {error && (
            <p className="flex items-center gap-1.5 text-sm text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </p>
          )}

          <Button type="submit" disabled={sending} className="w-full h-12 rounded-xl font-semibold gap-2">
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            Send message
          </Button>
        </form>
      )}
    </div>
  );
}