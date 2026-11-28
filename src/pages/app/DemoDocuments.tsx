import { useEffect, useState } from "react";
import { FileSpreadsheet, FileText, Download, Eye, Loader2, FlaskConical } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useOrgId } from "../../lib/actions";
import { useToast } from "../../lib/toast";
import { useIsDemoOrg, DEMO_DOCS, buildDemoDocument } from "../../lib/demo";
import { Card, PageHeader, Modal } from "../../components/ui";

export default function DemoDocumentsPage() {
  const orgId = useOrgId();
  const isDemo = useIsDemoOrg();
  const toast = useToast();
  const [preview, setPreview] = useState<{ name: string; label: string; content: string } | null>(null);
  const [loadingDoc, setLoadingDoc] = useState<string | null>(null);

  const open = async (name: string, label: string, download: boolean) => {
    if (!orgId) return;
    setLoadingDoc(name);
    try {
      const content = await buildDemoDocument(orgId, name);
      if (download) {
        const blob = new Blob([content], { type: name.endsWith(".txt") ? "text/plain" : "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.click();
        URL.revokeObjectURL(url);
        toast({ title: "Downloaded", description: name, variant: "success" });
      } else {
        setPreview({ name, label, content });
      }
    } catch (err) {
      toast({ title: "Could not open document", description: (err as Error).message, variant: "error" });
    } finally {
      setLoadingDoc(null);
    }
  };

  if (!isDemo) {
    return (
      <div>
        <PageHeader title="Demo documents" description="Sample business documents that belong to the demo workspace." />
        <Card className="flex items-center gap-3">
          <FlaskConical className="w-5 h-5 text-warning" />
          <div className="text-sm">
            You are not in the demo workspace. Load the demo business from the dashboard to see its documents.
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Demo documents"
        description="Fictional sample documents for Nexa Distributors Ltd. Generated live from the demo records — view them here or download as CSV."
      />
      <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-muted-foreground mb-4 flex gap-2.5">
        <FlaskConical className="w-4 h-4 text-warning shrink-0 mt-0.5" />
        <span>All documents and records on this page are <span className="font-medium text-foreground">fictional demonstration data</span> for Nexa Distributors Ltd. They are not real company records.</span>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {DEMO_DOCS.map((d) => (
          <Card key={d.name}>
            <div className="flex items-start gap-3">
              {d.name.endsWith(".txt") ? (
                <FileText className="w-8 h-8 text-primary shrink-0" />
              ) : (
                <FileSpreadsheet className="w-8 h-8 text-success shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-medium">{d.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{d.description}</div>
                <div className="text-xs text-muted-foreground mt-1 font-mono">{d.name}</div>
                <div className="flex gap-2 mt-3">
                  <button className="btn-outline btn-sm" onClick={() => open(d.name, d.label, false)} disabled={loadingDoc === d.name}>
                    {loadingDoc === d.name ? <Loader2 className="w-3 h-3 animate-spin" /> : <Eye className="w-3 h-3" />} View
                  </button>
                  <button className="btn-outline btn-sm" onClick={() => open(d.name, d.label, true)} disabled={loadingDoc === d.name}>
                    <Download className="w-3 h-3" /> Download
                  </button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.label ?? ""}>
        <div className="text-xs text-muted-foreground mb-3">{preview?.name} — fictional demonstration data</div>
        <pre className="text-xs bg-muted/30 rounded-md p-3 overflow-auto max-h-96 whitespace-pre scrollbar-thin font-mono">
          {preview?.content}
        </pre>
      </Modal>
    </div>
  );
}
