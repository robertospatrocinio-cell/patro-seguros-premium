import { openQuote, sealQuote } from "./quote-resume.ts";

Deno.test("retomada preserva acentos, exclui dados internos e vence em 24 horas", async () => {
  const env = "SUPABASE_SERVICE_ROLE_KEY";
  const previous = Deno.env.get(env);
  const now = Date.now;
  const start = now();
  try {
    Deno.env.set(env, crypto.randomUUID());
    Date.now = () => start;
    const values = { name: "João", message: "Cotação 🚗", update_token: "privado", id: "interno" };
    const token = await sealQuote(values, 3);
    const result = await openQuote(token);
    if (result.step !== 3 || result.values.name !== values.name || result.values.message !== values.message) {
      throw new Error("Dados não restaurados");
    }
    if ("update_token" in result.values || "id" in result.values) throw new Error("Campo interno compartilhado");
    Date.now = () => start + 86400000;
    let expired = false;
    try { await openQuote(token); } catch { expired = true; }
    if (!expired) throw new Error("Link vencido foi aceito");
  } finally {
    Date.now = now;
    if (previous === undefined) Deno.env.delete(env);
    else Deno.env.set(env, previous);
  }
});
