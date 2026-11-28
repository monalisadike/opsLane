import { useEffect, useState } from "react";
import { Users, Plus, Trash2, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId, useCan } from "../../lib/actions";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";
import { Card, PageHeader, EmptyState, Modal } from "../../components/ui";
import { formatDate, initials } from "../../lib/utils";

const ROLES = ["owner", "admin", "manager", "staff", "consultant"];

export default function MembersPage() {
  const orgId = useOrgId();
  const can = useCan();
  const { user } = useAuth();
  const toast = useToast();
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const [adding, setAdding] = useState(false);

  const load = async () => {
    if (!orgId) return;
    setLoading(true);
    const { data } = await supabase
      .from("memberships")
      .select("m_id, role, user_id, created_at, profile:profiles!memberships_user_id_fkey(full_name, email)")
      .eq("organisation_id", orgId)
      .order("created_at", { ascending: true });
    setMembers(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [orgId]);

  const invite = async () => {
    if (!orgId || !user) return;
    setAdding(true);
    try {
      // Look up user by email
      const { data: profile } = await supabase.from("profiles").select("id").eq("email", email.toLowerCase().trim()).maybeSingle();
      if (!profile) {
        toast({ title: "User not found", description: "That email isn't registered yet. Ask them to sign up first.", variant: "error" });
        setAdding(false);
        return;
      }
      const { error } = await supabase.from("memberships").insert({
        organisation_id: orgId,
        user_id: profile.id,
        role,
      });
      if (error) {
        if (error.code === "23505") toast({ title: "Already a member", variant: "error" });
        else toast({ title: "Failed", description: error.message, variant: "error" });
        setAdding(false);
        return;
      }
      toast({ title: "Member added", variant: "success" });
      setEmail(""); setRole("staff"); setAddOpen(false);
      load();
    } catch (err) {
      toast({ title: "Failed", description: (err as Error).message, variant: "error" });
    } finally {
      setAdding(false);
    }
  };

  const remove = async (mId: string, userId: string) => {
    if (userId === user?.id) { toast({ title: "Cannot remove yourself", variant: "error" }); return; }
    const { error } = await supabase.from("memberships").delete().eq("m_id", mId);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); return; }
    toast({ title: "Member removed" });
    load();
  };

  const changeRole = async (mId: string, newRole: string) => {
    const { error } = await supabase.from("memberships").update({ role: newRole }).eq("m_id", mId);
    if (error) { toast({ title: "Failed", description: error.message, variant: "error" }); return; }
    toast({ title: "Role updated" });
    load();
  };

  if (loading) return <div className="text-muted-foreground">Loading…</div>;

  return (
    <div>
      <PageHeader
        title="Members"
        description="People with access to this workspace and their roles."
        actions={can.isOwner && <button className="btn-primary btn-sm" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Add member</button>}
      />

      {members.length === 0 ? (
        <EmptyState icon={Users} title="No members" />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left font-medium px-3 py-2">Member</th>
                  <th className="text-left font-medium px-3 py-2">Role</th>
                  <th className="text-left font-medium px-3 py-2">Joined</th>
                  {can.isOwner && <th className="px-3 py-2"></th>}
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.m_id} className="border-b border-border last:border-0 hover:bg-muted/20">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="grid place-items-center w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-medium">
                          {initials(m.profile?.full_name || m.profile?.email || "U")}
                        </span>
                        <div>
                          <div className="font-medium">{m.profile?.full_name || "Unnamed"}</div>
                          <div className="text-xs text-muted-foreground">{m.profile?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      {can.isOwner && m.user_id !== user?.id ? (
                        <select className="select h-8 text-xs" value={m.role} onChange={(e) => changeRole(m.m_id, e.target.value)}>
                          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      ) : (
                        <span className="badge-primary capitalize">{m.role}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">{formatDate(m.created_at)}</td>
                    {can.isOwner && (
                      <td className="px-3 py-2 text-right">
                        {m.user_id !== user?.id && <button className="btn-ghost btn-sm text-error p-1" onClick={() => remove(m.m_id, m.user_id)}><Trash2 className="w-3 h-3" /></button>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add a member" size="sm">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Add an existing OpsLane user to this workspace by their email.</p>
          <label className="block">
            <span className="label">Email</span>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@company.com" />
          </label>
          <label className="block">
            <span className="label">Role</span>
            <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLES.filter((r) => r !== "owner").map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <button className="btn-primary w-full" onClick={invite} disabled={adding || !email}>{adding ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add member"}</button>
        </div>
      </Modal>
    </div>
  );
}
