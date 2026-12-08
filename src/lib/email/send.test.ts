import { describe, expect, it, vi } from "vitest";
import { sendMail } from "./send";

const mail = { to: "asha@example.com", subject: "Your ticket", html: "<p>Hi</p>", text: "Hi" };
const ok = () => vi.fn(async (_url: string, _init: RequestInit) => new Response("{}", { status: 200 }));
const sent = (fetcher: ReturnType<typeof ok>) => ({ url: fetcher.mock.calls[0][0], init: fetcher.mock.calls[0][1], body: JSON.parse(String(fetcher.mock.calls[0][1].body)) });

describe("sendMail", () => {
  it("uses the local test inbox in development", async () => {
    const fetcher = ok();
    expect(await sendMail(mail, { NODE_ENV: "development" }, fetcher)).toBe(true);
    expect(sent(fetcher).url).toBe("http://127.0.0.1:54324/api/v1/send");
    expect(sent(fetcher).body).toMatchObject({ To: [{ Email: "asha@example.com" }], Subject: "Your ticket", HTML: "<p>Hi</p>", Text: "Hi" });
  });

  it("uses Resend when a key is set", async () => {
    const fetcher = ok();
    await sendMail(mail, { NODE_ENV: "production", RESEND_API_KEY: "re_test", MAIL_FROM: "Events <tickets@example.com>" }, fetcher);
    expect(sent(fetcher).url).toBe("https://api.resend.com/emails");
    expect(sent(fetcher).init.headers).toMatchObject({ Authorization: "Bearer re_test" });
    expect(sent(fetcher).body).toMatchObject({ from: "Events <tickets@example.com>", to: ["asha@example.com"] });
  });

  it("sends nothing in production without a sender", async () => {
    const fetcher = ok();
    expect(await sendMail(mail, { NODE_ENV: "production" }, fetcher)).toBe(false);
    expect(await sendMail(mail, { NODE_ENV: "production", RESEND_API_KEY: "re_test" }, fetcher)).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports a refusal or a network failure without throwing", async () => {
    expect(await sendMail(mail, {}, async () => new Response("no", { status: 500 }))).toBe(false);
    expect(await sendMail(mail, {}, async () => Promise.reject(new Error("offline")))).toBe(false);
  });
});
