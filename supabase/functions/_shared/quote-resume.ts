// A link grants access to one snapshot, never to the live draft or its edit token.
// Only the server can open it. No additional copies of personal data in the DB.
const encoder = new TextEncoder();
const purpose = encoder.encode("patro:quote-resume:v1");
const lifetime = 24 * 60 * 60 * 1000;

async function resumeKey() {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new Error("Resume unavailable");
  const material = await crypto.subtle.importKey("raw", encoder.encode(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: purpose, info: encoder.encode("snapshot") }, material,
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"],
  );
}

function snapshot(input: unknown, step: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid snapshot");
  const fields = input as Record<string, unknown>;
  const text = (field: string, max: number) => {
    const value = fields[field] ?? "";
    if (typeof value !== "string" || value.length > max) throw new Error("Invalid field");
    return value;
  };
  const values = {
    name: text("name", 200), email: text("email", 320), phone: text("phone", 40),
    insuranceType: text("insuranceType", 100), message: text("message", 4000),
  };
  return { values, step: step === 2 || step === 3 ? step : 1 };
}

export async function sealQuote(values: unknown, step: unknown) {
  const data = { ...snapshot(values, step), issued: Date.now() };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: purpose }, await resumeKey(), encoder.encode(JSON.stringify(data)),
  );
  const bytes = new Uint8Array(iv.length + encrypted.byteLength);
  bytes.set(iv);
  bytes.set(new Uint8Array(encrypted), iv.length);
  if (bytes.length > 24000) throw new Error("Snapshot too large");
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function openQuote(token: unknown) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{40,32000}$/.test(token)) throw new Error("Invalid link");
  const bytes = Uint8Array.from(atob(token.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: purpose }, await resumeKey(), bytes.slice(12),
  );
  const data = JSON.parse(new TextDecoder().decode(plain));
  const age = Date.now() - data.issued;
  if (!Number.isSafeInteger(data.issued) || age < 0 || age >= lifetime) throw new Error("Expired link");
  return snapshot(data.values, data.step);
}
