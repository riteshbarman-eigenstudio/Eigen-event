// Server only. Plain web requests: Resend when a key is set, otherwise the local test inbox.
export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

type Env = Record<string, string | undefined>;
type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

function request(mail: Mail, env: Env): [string, RequestInit] | null {
  const json = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (env.RESEND_API_KEY) {
    if (!env.MAIL_FROM) return null;
    const body = { from: env.MAIL_FROM, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text };
    return ["https://api.resend.com/emails", json(body, { Authorization: `Bearer ${env.RESEND_API_KEY}` })];
  }
  // Never fall back to the test inbox on a live site unless it is asked for by name.
  if (env.NODE_ENV === "production" && !env.MAILPIT_URL) return null;
  const body = { From: { Email: "tickets@eigenevent.local", Name: "Eigen Event" }, To: [{ Email: mail.to }], Subject: mail.subject, HTML: mail.html, Text: mail.text };
  return [`${env.MAILPIT_URL ?? "http://127.0.0.1:54324"}/api/v1/send`, json(body)];
}

/** True when the mail was accepted. Never throws: a booking stands even if its email fails. */
export async function sendMail(mail: Mail, env: Env = process.env, fetcher: Fetcher = fetch) {
  const call = request(mail, env);
  if (!call) {
    console.error("Email not sent: set RESEND_API_KEY and MAIL_FROM.");
    return false;
  }
  try {
    const response = await fetcher(...call);
    if (!response.ok) console.error(`Email not sent: the mail service answered ${response.status}.`);
    return response.ok;
  } catch {
    console.error("Email not sent: the mail service could not be reached.");
    return false;
  }
}
