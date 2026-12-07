import nodemailer, { type Transporter } from "nodemailer";

export type Booking = {
  name: string;
  email: string;
  phone: string;
  date: string;
  slot?: string;
  message?: string;
  unit?: string;
};

let transporter: Transporter | null = null;

/** One SMTP connection setup per server instance, created on first use. */
export function getTransporter(): Transporter {
  if (transporter) return transporter;
  if (process.env.MAIL_TRANSPORT === "json") {
    // Used by the tests: builds the message but sends nothing.
    transporter = nodemailer.createTransport({ jsonTransport: true });
    return transporter;
  }
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) throw new Error("SMTP_USER and SMTP_PASS must be set");
  const port = Number(process.env.SMTP_PORT ?? 465);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port,
    secure: port === 465, // 465 = TLS from the start, 587 = STARTTLS
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

export function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function prettyDate(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

const shell = (body: string) => `<!doctype html><html><body style="margin:0;background:#f3ede2;font-family:Arial,Helvetica,sans-serif;color:#14110f">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-top:4px solid #c8792c">
<tr><td style="padding:28px 32px 8px;font-family:Georgia,serif;font-size:22px;letter-spacing:6px">AAROHA</td></tr>
<tr><td style="padding:0 32px 28px;font-size:15px;line-height:1.6">${body}</td></tr>
</table>
<p style="font-size:11px;color:#8a8178;margin-top:16px">AAROHA Residences is a concept project made for a design assignment.</p>
</td></tr></table></body></html>`;

function rows(b: Booking) {
  const data: [string, string][] = [
    ["Name", b.name],
    ["Email", b.email],
    ["Phone", b.phone],
    ["Preferred date", prettyDate(b.date)],
    ["Time of day", b.slot || "Any"],
    ["Home", b.unit || "Not chosen yet"],
    ["Message", b.message || "None"],
  ];
  return `<table cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;margin:12px 0">${data
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;color:#8a8178;width:140px;vertical-align:top">${k}</td><td style="padding:8px 0;border-bottom:1px solid #eee">${esc(v).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("")}</table>`;
}

function from() {
  const name = process.env.MAIL_FROM_NAME ?? "AAROHA Residences";
  return `"${name}" <${process.env.SMTP_USER ?? "noreply@example.com"}>`;
}

export async function sendLeadEmail(b: Booking) {
  const to = process.env.SALES_INBOX || process.env.SMTP_USER || "sales@example.com";
  return getTransporter().sendMail({
    from: from(),
    to,
    replyTo: b.email,
    subject: `Site visit request: ${b.name}${b.unit ? ` for ${b.unit}` : ""}, ${b.date}`,
    text: `New site visit request\n\nName: ${b.name}\nEmail: ${b.email}\nPhone: ${b.phone}\nDate: ${b.date}\nTime: ${b.slot || "Any"}\nHome: ${b.unit || "-"}\nMessage: ${b.message || "-"}`,
    html: shell(`<p style="margin:0 0 4px;font-size:12px;letter-spacing:2px;color:#c8792c;text-transform:uppercase">New site visit request</p>
<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;margin:0 0 8px">${esc(b.name)} wants to visit</h1>
${rows(b)}<p style="color:#8a8178;font-size:13px">Reply to this email to reach the visitor directly.</p>`),
  });
}

export async function sendConfirmationEmail(b: Booking) {
  const first = b.name.split(" ")[0];
  return getTransporter().sendMail({
    from: from(),
    to: b.email,
    subject: "Your AAROHA site visit request",
    text: `Hi ${first},\n\nThanks for booking a visit to AAROHA Residences. We have your request for ${prettyDate(b.date)} (${b.slot || "any time"}). Our team will call you on ${b.phone} within one working day to confirm.\n\nAAROHA Experience Centre, Varthur Main Road, Whitefield, Bengaluru 560066`,
    html: shell(`<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;margin:0 0 12px">Thank you, ${esc(first)}.</h1>
<p>We have your request to visit AAROHA Residences. Our team will call you on <b>${esc(b.phone)}</b> within one working day to confirm the slot.</p>
${rows(b)}
<p><b>Where to find us</b><br>AAROHA Experience Centre<br>Varthur Main Road, Whitefield, Bengaluru 560066<br>Open every day, 10 am to 7 pm</p>`),
  });
}
