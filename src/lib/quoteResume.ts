import { supabase } from "@/integrations/supabase/client";
import type { CotacaoInput } from "./leadValidation";

type QuoteLink = { token?: string; legacy?: string };

export function takeQuoteLink(): QuoteLink | undefined {
  const source = window as Window & { __takeQuoteLink?: () => QuoteLink };
  const link = source.__takeQuoteLink?.();
  if (link) return link;
  // Fallback for cached HTML that predates the early cleanup in index.html.
  const url = new URL(window.location.href);
  const sealed = url.hash.startsWith("#retomar=");
  if (!sealed && !url.searchParams.has("resume")) return;
  const fallback = sealed ? { token: url.hash.slice(9) } : { legacy: url.searchParams.get("resume") ?? "" };
  if (sealed) url.hash = "";
  url.searchParams.delete("resume");
  window.history.replaceState(window.history.state, "", url.href);
  return fallback;
}

// Never use untrusted keys as paths in react-hook-form, even from local storage.
export function readProgress(input: unknown) {
  if (!input || typeof input !== "object") throw new Error("Invalid progress");
  const { values, step } = input as { values?: Record<string, unknown>; step?: number };
  if (!values || typeof values !== "object" || Array.isArray(values) || (step !== 1 && step !== 2 && step !== 3)) {
    throw new Error("Invalid progress");
  }
  const field = (name: string, max: number) => {
    const value = values[name] ?? "";
    if (typeof value !== "string" || value.length > max) throw new Error("Invalid field");
    return value;
  };
  return { step, values: {
    name: field("name", 200), email: field("email", 320), phone: field("phone", 40),
    insuranceType: field("insuranceType", 100), message: field("message", 4000),
  } };
}

export async function restoreQuote(link: QuoteLink) {
  // Older links are untrusted form input, not proof of ownership or identity.
  if (link.legacy && link.legacy.length <= 32000) {
    const legacy = JSON.parse(atob(link.legacy.replaceAll(" ", "+")));
    const age = Date.now() - legacy.timestamp;
    if (!Number.isSafeInteger(legacy.timestamp) || age < 0 || age >= 86400000) throw new Error("Expired link");
    return readProgress(legacy);
  }
  if (!link.token || !/^[\w-]{40,32000}$/.test(link.token)) throw new Error("Invalid link");
  const { data, error } = await supabase.functions.invoke("save-partial-quote", {
    body: { action: "open-quote", token: link.token },
  });
  if (error) throw new Error("Link unavailable");
  return readProgress(data);
}

export async function prepareWhatsApp(values: CotacaoInput, step: number) {
  const { data, error } = await supabase.functions.invoke("save-partial-quote", {
    body: { action: "seal-quote", values, step },
  });
  if (error || typeof data?.token !== "string" || !/^[\w-]{40,32000}$/.test(data.token)) {
    throw new Error("Link unavailable");
  }
  const link = `${window.location.origin}/cotacao#retomar=${data.token}`;
  const text = `Continue sua cotação na Patro Seguros em até 24 horas. Quem tiver este link poderá ver os dados preenchidos. Não encaminhe a terceiros. ${link}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
