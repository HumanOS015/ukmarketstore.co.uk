import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Badge } from "@/components/ui/badge";
import { Mail, Trash2, Loader2, CheckCircle } from "lucide-react";
import moment from "moment";
import { toast } from "sonner";

export default function ContactMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { items } = await base44.entities.ContactMessage.list({ sort: "-created_date", limit: 100 });
    setMessages(items);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id, status) => {
    await base44.entities.ContactMessage.update(id, { status });
    setMessages((current) => current.map((m) => (m.id === id ? { ...m, status } : m)));
  };

  const remove = async (id) => {
    await base44.entities.ContactMessage.delete(id);
    setMessages((current) => current.filter((m) => m.id !== id));
    toast.success("Message deleted");
  };

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  if (messages.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-8">No contact messages yet.</p>;
  }

  return (
    <div className="space-y-2">
      {messages.map((m) => (
        <div key={m.id} className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium text-sm truncate">{m.name}</p>
                <Badge
                  variant={m.status === "new" ? "default" : "secondary"}
                  className="text-[10px]"
                >
                  {m.status}
                </Badge>
                <span className="text-[10px] text-muted-foreground">
                  {moment(m.created_date).format("DD MMM YYYY, HH:mm")}
                </span>
              </div>
              <a
                href={`mailto:${m.email}`}
                className="text-xs text-primary hover:underline break-all"
              >
                {m.email}
              </a>
              {m.subject && <p className="text-sm font-medium mt-1.5">{m.subject}</p>}
              <p className="text-sm text-muted-foreground whitespace-pre-wrap mt-1">{m.message}</p>
            </div>
            <div className="flex flex-col gap-1.5 shrink-0">
              {m.status === "new" && (
                <button
                  onClick={() => setStatus(m.id, "read")}
                  title="Mark as read"
                  className="w-9 h-9 rounded-lg border border-border flex items-center justify-center hover:bg-muted transition-colors"
                >
                  <CheckCircle className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => remove(m.id)}
                title="Delete"
                className="w-9 h-9 rounded-lg border border-border flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}