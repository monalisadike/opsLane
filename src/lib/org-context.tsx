import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

export type Membership = {
  membership_id: string;
  role: string;
  organisation: {
    id: string;
    name: string;
    industry: string | null;
    country: string | null;
    is_demo?: boolean;
  };
};

type OrgContextValue = {
  memberships: Membership[];
  activeOrgId: string | null;
  activeRole: string | null;
  loading: boolean;
  setActiveOrg: (orgId: string) => void;
  refresh: () => Promise<void>;
};

const OrgContext = createContext<OrgContextValue | undefined>(undefined);

export function OrgProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) {
      setMemberships([]);
      setActiveOrgIdState(null);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("memberships")
      .select(
        "id:m_id, role, organisation:organisations(id, name, industry, country, is_demo)"
      )
      .eq("user_id", user.id);
    const list = (data ?? []) as unknown as Membership[];
    setMemberships(list);
    const stored = localStorage.getItem("opslane.activeOrg");
    const exists = list.find((m) => m.organisation.id === stored);
    const next = exists
      ? stored!
      : list[0]?.organisation.id ?? null;
    setActiveOrgIdState(next);
    if (next) localStorage.setItem("opslane.activeOrg", next);
    setLoading(false);
  }

  useEffect(() => {
    setLoading(true);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const setActiveOrg = (orgId: string) => {
    setActiveOrgIdState(orgId);
    localStorage.setItem("opslane.activeOrg", orgId);
  };

  const activeMembership =
    memberships.find((m) => m.organisation.id === activeOrgId) ?? null;

  return (
    <OrgContext.Provider
      value={{
        memberships,
        activeOrgId,
        activeRole: activeMembership?.role ?? null,
        loading,
        setActiveOrg,
        refresh: load,
      }}
    >
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error("useOrg must be used within OrgProvider");
  return ctx;
}
