import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";

import { ApiError } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { AuthShell } from "../components/AuthShell";
import { ErrorBox, Field, PasswordInput } from "../components/ui";

export function RegisterPage() {
  const { me, register } = useAuth();
  const [form, setForm] = useState({ business_name: "", full_name: "", phone: "+998 ", password: "", accept_terms: false });
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (me) return <Navigate to="/" replace />;

  const set = (k: "business_name" | "full_name" | "phone" | "password") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await register(form);
    } catch (err) {
      setError((err as Error).message);
      if (err instanceof ApiError) setFields(err.fields);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Ro'yxatdan o'tish" subtitle="Do'koningizni bir daqiqada oching">
      <form className="stack" onSubmit={submit}>
        {error && <ErrorBox message={error} />}
        <Field label="Do'kon nomi" error={fields.business_name}>
          <input className="input" value={form.business_name} onChange={set("business_name")} required />
        </Field>
        <Field label="Ismingiz" error={fields.full_name}>
          <input className="input" value={form.full_name} onChange={set("full_name")} autoComplete="name" />
        </Field>
        <Field label="Telefon raqami" error={fields.phone}>
          <input className={`input ${fields.phone ? "invalid" : ""}`} type="tel" inputMode="tel" value={form.phone}
                 onChange={set("phone")} autoComplete="username" required />
        </Field>
        <Field label="Parol" error={fields.password} hint="Kamida 8 belgi, faqat raqamlardan iborat bo'lmasin">
          <PasswordInput className={fields.password ? "invalid" : ""} value={form.password}
                 onChange={set("password")} autoComplete="new-password" minLength={8} required />
        </Field>
        <div className="field">
          <label className="row gap-2 terms-check">
            <input type="checkbox" checked={form.accept_terms} required
                   onChange={(e) => setForm({ ...form, accept_terms: e.target.checked })} />
            <span>
              <Link to="/oferta" target="_blank">Foydalanish shartlari (ommaviy oferta)</Link> va{" "}
              <Link to="/maxfiylik" target="_blank">maxfiylik siyosati</Link> bilan tanishdim va roziman
            </span>
          </label>
          {fields.accept_terms && <span className="field-error" role="alert">{fields.accept_terms}</span>}
        </div>
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? "Yaratilmoqda..." : "Do'konni yaratish"}</button>
        <p className="muted center">
          Hisobingiz bormi? <Link to="/login">Kirish</Link>
        </p>
      </form>
    </AuthShell>
  );
}
