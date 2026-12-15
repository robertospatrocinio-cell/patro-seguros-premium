import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

import { receiveEo } from "../_shared/eo-intake.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ALLOWED_ORIGINS = [
  "https://www.patroseguros.com.br",
  "https://www.patroseguros.com.br",
  "https://patroseguros.lovable.app",
];
const ALLOWED_ORIGIN_SUFFIXES = [".lovable.app", ".lovableproject.com"];

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  try {
    const host = new URL(origin).hostname;
    return ALLOWED_ORIGIN_SUFFIXES.some((s) => host.endsWith(s));
  } catch {
    return false;
  }
}

const isEmail = (s: unknown) =>
  typeof s === "string" && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(s);

const digits = (s: string) => s.replace(/\D/g, "");

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const origin = req.headers.get("origin");
    if (!isAllowedOrigin(origin)) {
      return new Response(JSON.stringify({ error: "Origin not allowed" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization") || req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const jwt = authHeader.replace("Bearer ", "").trim();
    const supabaseAuthClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );
    const eoForm = req.method === "POST" && (req.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data;");
    // The form is public. Admit the configured public gateway credential or an authenticated user;
    // neither is administrative authorization. This path only creates an intake.
    const publicKeys = [Deno.env.get("SUPABASE_ANON_KEY"), Deno.env.get("SUPABASE_PUBLISHABLE_KEY"), ...(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "").split(",")].filter(Boolean);
    const authorized = req.method === "POST" && (
      publicKeys.includes(jwt) || !!(await supabaseAuthClient.auth.getUser(jwt)).data.user
    );
    if (!authorized) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ip =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
      "unknown";

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: isAllowed } = await supabaseAdmin.rpc("check_rate_limit", {
      p_key: `submit-lead:${ip}`,
      p_window_seconds: 300,
      p_max_requests: 5,
    });
    if (!isAllowed) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (eoForm) return await receiveEo(req, supabaseAdmin, ip, corsHeaders);
    const body = await req.json();
    if (body?.intake === "referral-v1") {
      const reply = (status: number) => new Response(JSON.stringify(
        status === 200 ? { success: true } : { error: status === 429 ? "rate" : "referral" }
      ), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
      const field = (key: string) => typeof body[key] === "string" ? body[key].trim() : "";
      const phoneOk = (value: string) => value.length <= 30 && /^\d{10,15}$/.test(digits(value));
      if (body.consent !== true || !isEmail(field("referrerEmail")) ||
          (field("referredEmail") && !isEmail(field("referredEmail"))) ||
          !phoneOk(field("referrerPhone")) || !phoneOk(field("referredPhone")) ||
          !field("relationship") || !field("insuranceType") || field("notes").length > 500 ||
          [field("referrerName"), field("referredName")].some(name => name.length < 3 || name.length > 120)) {
        return reply(400);
      }
      // Never forward client-supplied CRM IDs, reward flags, dates or status.
      const { error } = await supabaseAdmin.from("referrals").insert({
        referrer_name: field("referrerName"), referrer_email: field("referrerEmail"),
        referrer_phone: field("referrerPhone"), referrer_relationship: field("relationship"),
        referred_name: field("referredName"), referred_phone: field("referredPhone"),
        referred_email: field("referredEmail") || null, insurance_type_interest: field("insuranceType"),
        notes: field("notes") || null, source_page: "/indique-e-ganhe", ip_address: ip,
        user_agent: req.headers.get("user-agent")?.slice(0, 500) ?? null, status: "pending",
      });
      if (error) return reply(error.message.includes("Muitas indicações") ? 429 : 400);
      return reply(200);
    }
    const full_name = typeof body.full_name === "string" ? body.full_name.trim().slice(0, 200) : "";
    const email = typeof body.email === "string" ? body.email.trim().slice(0, 200) : "";
    const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 30) : "";
    const insurance_type =
      typeof body.insurance_type === "string" ? body.insurance_type.slice(0, 100) : null;
    const source_page =
      typeof body.source_page === "string" ? body.source_page.slice(0, 200) : null;
    const raw_data = body.raw_data && typeof body.raw_data === "object" ? body.raw_data : null;

    if (!full_name || full_name.length < 2) {
      return new Response(JSON.stringify({ error: "Nome inválido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!email && !phone) {
      return new Response(JSON.stringify({ error: "Informe e-mail ou telefone" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (email && !isEmail(email)) {
      return new Response(JSON.stringify({ error: "E-mail inválido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (phone && digits(phone).length < 10) {
      return new Response(JSON.stringify({ error: "Telefone inválido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Attribution is descriptive only: never use these client values for authorization.
    const campaign = (value: unknown) => typeof value === "string"
      && /^[\p{L}\p{N}_. ()+\-]{1,100}$/u.test(value) && !/\d{8,}/.test(value) ? value : null;
    const safePath = (value: unknown) => typeof value === "string"
      && value.startsWith("/") && !value.startsWith("//") ? value.split(/[?#]/)[0].slice(0, 200) : null;
    const attribution = {
      utm_source: campaign(body.utm_source),
      utm_medium: campaign(body.utm_medium),
      utm_campaign: campaign(body.utm_campaign),
      landing_page: safePath(body.landing_page),
    };
    const { error } = await supabaseAdmin.from("leads").insert({
      full_name,
      email: email || null,
      phone: phone || null,
      insurance_type,
      source_page: safePath(source_page) ?? source_page?.split(/[?#]/)[0],
      utm_source: attribution.utm_source,
      utm_medium: attribution.utm_medium,
      utm_campaign: attribution.utm_campaign,
      raw_data: { ...raw_data, attribution },
      ip_address: ip,
    });

    if (error) {
      console.error("submit-lead insert error:", error);
      return new Response(JSON.stringify({ error: "Falha ao registrar lead" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("submit-lead error:", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});