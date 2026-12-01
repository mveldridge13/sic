// Profile → Send feedback. Saves the message in public.feedback, then emails it to the feedback inbox
// with the sender's email as reply-to, so a reply from the inbox goes straight back to them.
//
// The app sends { kind: 'product' | 'support', message, details?, screenshot?: base64 JPEG, appVersion?,
// platform?, device? }. Product: message = the idea, details = how it would help. Support: message =
// what happened, details = what they expected. Older builds send no kind or details (product).
// The message is saved first, so it's kept even if the email fails or isn't set up yet; the app is
// told it was sent either way. A screenshot goes in the email only.
//
// Secrets: RESEND_API_KEY (without it, feedback is only saved), FEEDBACK_TO (defaults to
// feedback@sic-app.com), FEEDBACK_FROM (defaults to "sic. feedback <noreply@sic-app.com>"; its
// domain must be verified in Resend).

import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const env = (name: string) =>
  Deno.env.get(name) ?? Deno.env.get(name.toLowerCase());
const TO = env("FEEDBACK_TO") ?? "feedback@sic-app.com";
const FROM = env("FEEDBACK_FROM") ?? "sic. feedback <noreply@sic-app.com>";

const MAX_MESSAGE = 5000;
const MAX_SCREENSHOT = 10_000_000; // base64 characters, about 7.5 MB
const PER_DAY = 20;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

const short = (value: unknown, max = 100) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

function escapeHtml(text: string) {
  return text.replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ]!,
  );
}

// The email the team gets: sic. colours, one card per answer, the screenshot inline, a Reply button.
// Tables and inline styles, because that's what email apps (Outlook especially) render reliably.
const C = {
  deep: "#605574",
  deepest: "#3F3650",
  coralSoft: "#F7DDD8",
  lavender: "#E6DDF2",
  cream: "#FAF0EB",
  red: "#EF4444",
  muted: "#7A7186",
  line: "#EDE6E2",
};
const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function feedbackEmail(e: {
  kind: "product" | "support";
  kindLabel: string;
  name: string | null;
  email: string | null;
  asked: [string, string][];
  meta: [string, string][];
  hasScreenshot: boolean;
  replySubject: string;
}) {
  const pill = e.kind === "support" ? C.coralSoft : C.lavender;
  const who = escapeHtml(e.name ?? e.email ?? "Someone");
  const cards = e.asked
    .map(
      ([q, a]) => `
      <tr><td style="padding:0 0 12px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:14px;border:1px solid ${C.line}">
          <tr><td style="padding:16px 18px">
            <div style="font:600 12px ${FONT};letter-spacing:.04em;text-transform:uppercase;color:${C.muted};margin:0 0 6px">${escapeHtml(q)}</div>
            <div style="font:400 16px/1.5 ${FONT};color:${C.deepest};white-space:pre-wrap">${escapeHtml(a)}</div>
          </td></tr>
        </table>
      </td></tr>`,
    )
    .join("");
  const shot = e.hasScreenshot
    ? `
      <tr><td style="padding:0 0 12px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:14px;border:1px solid ${C.line}">
          <tr><td style="padding:16px 18px">
            <div style="font:600 12px ${FONT};letter-spacing:.04em;text-transform:uppercase;color:${C.muted};margin:0 0 10px">Screenshot</div>
            <img src="cid:screenshot" alt="Screenshot" width="240" style="display:block;max-width:100%;height:auto;border-radius:10px;border:1px solid ${C.line}">
          </td></tr>
        </table>
      </td></tr>`
    : "";
  const reply = e.email
    ? `
      <tr><td style="padding:8px 0 20px" align="left">
        <a href="mailto:${encodeURIComponent(e.email)}?subject=${encodeURIComponent(e.replySubject)}"
           style="display:inline-block;background:${C.deep};color:#ffffff;font:700 15px ${FONT};text-decoration:none;padding:12px 22px;border-radius:999px">Reply to ${who}</a>
      </td></tr>`
    : "";
  const metaRows = e.meta
    .map(
      ([k, v]) => `
          <tr>
            <td style="font:400 13px ${FONT};color:${C.muted};padding:3px 14px 3px 0;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td>
            <td style="font:400 13px ${FONT};color:${C.deepest};padding:3px 0">${escapeHtml(v)}</td>
          </tr>`,
    )
    .join("");

  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:${C.cream}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream}">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
        <tr><td style="background:${C.deep};border-radius:18px 18px 0 0;padding:20px 22px">
          <span style="font:800 26px ${FONT};color:#ffffff;letter-spacing:-.02em">sic<span style="color:${C.red}">.</span></span>
          <span style="font:400 14px ${FONT};color:rgba(255,255,255,.75);padding-left:8px">feedback</span>
        </td></tr>
        <tr><td style="background:${C.cream};padding:20px 0 0">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr><td style="padding:0 0 14px">
              <span style="display:inline-block;background:${pill};color:${C.deepest};font:700 13px ${FONT};padding:6px 12px;border-radius:999px">${escapeHtml(e.kindLabel)}</span>
            </td></tr>
            <tr><td style="padding:0 0 16px;font:700 22px/1.3 ${FONT};color:${C.deepest}">From ${who}</td></tr>
            ${cards}
            ${shot}
            ${reply}
            <tr><td style="border-top:1px solid ${C.line};padding:14px 0 0">
              <table role="presentation" cellpadding="0" cellspacing="0">${metaRows}
              </table>
            </td></tr>
          </table>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply(405, { error: "Use POST" });

  const authorization = req.headers.get("Authorization");
  if (!authorization) return reply(401, { error: "Sign in to send feedback" });
  const asUser = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    {
      global: { headers: { Authorization: authorization } },
    },
  );
  const { data: auth } = await asUser.auth.getUser();
  const user = auth?.user;
  if (!user) return reply(401, { error: "Sign in to send feedback" });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: "Write a message first" });
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return reply(400, { error: "Write a message first" });
  if (message.length > MAX_MESSAGE)
    return reply(400, {
      error: `Please keep it under ${MAX_MESSAGE} characters`,
    });
  const kind = body.kind === "support" ? "support" : "product";
  const details =
    typeof body.details === "string" && body.details.trim()
      ? body.details.trim()
      : null;
  if (details && details.length > MAX_MESSAGE)
    return reply(400, {
      error: `Please keep it under ${MAX_MESSAGE} characters`,
    });

  const screenshot = body.screenshot;
  if (screenshot !== undefined && screenshot !== null) {
    if (
      typeof screenshot !== "string" ||
      screenshot.length > MAX_SCREENSHOT ||
      !screenshot.startsWith("/9j/") ||
      !/^[A-Za-z0-9+/]+=*$/.test(screenshot)
    ) {
      return reply(400, {
        error:
          "That screenshot is too big or isn’t a picture. Try another, or send without it.",
      });
    }
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("feedback")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", since);
  if ((count ?? 0) >= PER_DAY)
    return reply(429, {
      error: "Thanks for all the feedback! Please try again tomorrow.",
    });

  const { data: profile } = await admin
    .from("profiles")
    .select("name")
    .eq("id", user.id)
    .maybeSingle();
  const row = {
    user_id: user.id,
    email: user.email ?? null,
    name: short(profile?.name),
    kind,
    message,
    details,
    app_version: short(body.appVersion, 40),
    platform: short(body.platform, 40),
    device: short(body.device),
    has_screenshot: typeof screenshot === "string",
  };
  const saved = await admin.from("feedback").insert(row).select("id").single();
  if (saved.error || !saved.data) {
    console.error("Saving feedback failed", saved.error);
    return reply(500, {
      error: "Couldn’t send your feedback. Please try again.",
    });
  }

  const key = env("RESEND_API_KEY");
  if (!key) return reply(200, { ok: true, emailed: false });

  const kindLabel = kind === "support" ? "🛟 Support" : "💡 Product feedback";
  const questions =
    kind === "support"
      ? [
          ["What happened?", message],
          ["What did they expect?", details],
        ]
      : [
          ["Their idea", message],
          ["How would it help?", details],
        ];
  const asked = questions.filter((q): q is [string, string] => !!q[1]);
  const appLine =
    [row.app_version && `sic. ${row.app_version}`, row.platform, row.device]
      .filter(Boolean)
      .join(" · ") || "—";
  const sentAt = new Date().toLocaleString("en-AU", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Australia/Sydney",
  });
  const firstLine = message.split("\n")[0].slice(0, 60);
  const subject = `${kindLabel} from ${row.name ?? row.email ?? "a sic. user"}: ${firstLine}${message.length > firstLine.length ? "…" : ""}`;
  const meta: [string, string][] = [
    [
      "From",
      row.name
        ? `${row.name} · ${row.email ?? "no email"}`
        : (row.email ?? "—"),
    ],
    ["App", appLine],
    ["Sent", `${sentAt} (Sydney)`],
    ["Reference", saved.data.id],
  ];

  const text = [
    kindLabel,
    "",
    ...asked.flatMap(([q, a]) => [q, a, ""]),
    typeof screenshot === "string" ? "Screenshot attached.\n" : "",
    "—",
    ...meta.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");
  const html = feedbackEmail({
    kind,
    kindLabel,
    name: row.name,
    email: row.email,
    asked,
    meta,
    hasScreenshot: typeof screenshot === "string",
    replySubject: `Re: ${subject}`,
  });

  let emailError: string | null = null;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        ...(row.email ? { reply_to: row.email } : {}),
        subject,
        text,
        html,
        // content_id lets the email show the screenshot inline (cid:screenshot); it's also a normal attachment.
        ...(typeof screenshot === "string"
          ? {
              attachments: [
                {
                  filename: "screenshot.jpg",
                  content: screenshot,
                  content_id: "screenshot",
                },
              ],
            }
          : {}),
      }),
    });
    if (!res.ok)
      emailError = `${res.status} ${(await res.text()).slice(0, 500)}`;
  } catch (err) {
    emailError = String(err).slice(0, 500);
  }

  await admin
    .from("feedback")
    .update(
      emailError
        ? { email_error: emailError }
        : { emailed_at: new Date().toISOString() },
    )
    .eq("id", saved.data.id);
  if (emailError) console.error("Emailing feedback failed", emailError);

  // The message is saved either way, so the person doesn't need to send it again.
  return reply(200, { ok: true, emailed: !emailError });
});
