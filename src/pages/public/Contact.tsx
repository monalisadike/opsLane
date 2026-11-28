import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Send } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function ContactPage() {
  const [form, setForm] = useState({
    business_name: "",
    contact_person: "",
    email: "",
    phone: "",
    industry: "Distribution",
    business_size: "1-10",
    current_software: "",
    challenges: "",
    preferred_contact: "Email",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await supabase.from("contact_requests").insert(form);
    setSubmitting(false);
    if (error) {
      setError("Something went wrong submitting the form. Please try again.");
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="grid place-items-center w-14 h-14 rounded-full bg-success/10 text-success mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-semibold mt-4">Thank you</h1>
        <p className="text-muted-foreground mt-2">
          We've received your request and will be in touch shortly.
        </p>
        <Link to="/" className="btn-outline mt-6 inline-flex">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Request an assessment</h1>
      <p className="text-muted-foreground mt-2">
        Tell us about your business and the operational challenges you're facing.
        We'll review and get back to you.
      </p>

      <form onSubmit={submit} className="card p-6 mt-8 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Business name" required>
            <input className="input" required value={form.business_name} onChange={(e) => set("business_name", e.target.value)} />
          </Field>
          <Field label="Contact person" required>
            <input className="input" required value={form.contact_person} onChange={(e) => set("contact_person", e.target.value)} />
          </Field>
          <Field label="Business email" required>
            <input type="email" className="input" required value={form.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Phone number">
            <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="Industry">
            <select className="select" value={form.industry} onChange={(e) => set("industry", e.target.value)}>
              {["Distribution", "Logistics", "Banking", "Insurance", "Manufacturing", "Retail", "Other"].map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
          <Field label="Business size">
            <select className="select" value={form.business_size} onChange={(e) => set("business_size", e.target.value)}>
              {["1-10", "11-50", "51-200", "201-500", "500+"].map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Current software used">
          <input className="input" placeholder="e.g. Excel, WhatsApp, Tally" value={form.current_software} onChange={(e) => set("current_software", e.target.value)} />
        </Field>
        <Field label="Main operational challenges">
          <textarea className="textarea" rows={4} value={form.challenges} onChange={(e) => set("challenges", e.target.value)} placeholder="Describe the repetitive or inefficient processes you'd like to improve." />
        </Field>
        <Field label="Preferred contact method">
          <select className="select" value={form.preferred_contact} onChange={(e) => set("preferred_contact", e.target.value)}>
            {["Email", "Phone", "WhatsApp"].map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>

        {error && <div className="text-sm text-error">{error}</div>}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? "Submitting…" : <>Submit request <Send className="w-4 h-4" /></>}
        </button>
      </form>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}{required && <span className="text-error"> *</span>}</span>
      {children}
    </label>
  );
}
