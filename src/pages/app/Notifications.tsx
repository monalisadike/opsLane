import { useEffect, useState } from "react";
import { Bell, Check, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { Card, PageHeader, EmptyState } from "../../components/ui";
import { timeAgo } from "../../lib/utils";
import { Link } from "react-router-dom";

export default function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    setItems((p) => p.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  const markAll = async () => {
    const unread = items.filter((n) => !n.read).map((n) => n.id);
    if (unread.length === 0) return;
    await supabase.from("notifications").update({ read: true }).in("id", unread);
    setItems((p) => p.map((n) => ({ ...n, read: true })));
  };

  const remove = async (id: string) => {
    await supabase.from("notifications").delete().eq("id", id);
    setItems((p) => p.filter((n) => n.id !== id));
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  const unread = items.filter((n) => !n.read).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={`${unread} unread of ${items.length} total`}
        actions={unread > 0 && <button className="btn-outline btn-sm" onClick={markAll}><Check className="w-3 h-3" /> Mark all read</button>}
      />
      {items.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You'll be notified here when actions need your attention." />
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <Card key={n.id} className={n.read ? "opacity-70" : ""}>
              <div className="flex items-start gap-3">
                <div className={`grid place-items-center w-8 h-8 rounded-full shrink-0 ${n.read ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{n.title}</span>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-primary" />}
                  </div>
                  {n.body && <div className="text-sm text-muted-foreground mt-0.5">{n.body}</div>}
                  <div className="text-xs text-muted-foreground mt-1">{timeAgo(n.created_at)}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {n.link && <Link to={n.link} className="btn-ghost btn-sm text-xs">View</Link>}
                  {!n.read && <button className="btn-ghost btn-sm p-1" onClick={() => markRead(n.id)}><Check className="w-3 h-3" /></button>}
                  <button className="btn-ghost btn-sm p-1 text-muted-foreground" onClick={() => remove(n.id)}><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
