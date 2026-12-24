import { parseWebhook, verifySignature } from "./whatsapp";

export { Conversation } from "./conversation";

async function secretsMatch(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [x, y] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(x, y);
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/webhook") return new Response("Not found", { status: 404 });

    // Meta calls this once, when the webhook URL is saved.
    if (request.method === "GET") {
      const token = url.searchParams.get("hub.verify_token") ?? "";
      const valid =
        url.searchParams.get("hub.mode") === "subscribe" &&
        Boolean(env.WHATSAPP_VERIFY_TOKEN) &&
        (await secretsMatch(token, env.WHATSAPP_VERIFY_TOKEN));
      return valid
        ? new Response(url.searchParams.get("hub.challenge") ?? "")
        : new Response("Forbidden", { status: 403 });
    }
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });

    const body = await request.arrayBuffer();
    const signature = request.headers.get("x-hub-signature-256");
    if (!(await verifySignature(body, signature, env.WHATSAPP_APP_SECRET))) {
      return new Response("Invalid signature", { status: 401 });
    }

    // Only save here; the reply is written in the Conversation's alarm. If saving
    // throws, the 500 makes Meta redeliver, and known message IDs are ignored.
    const messages = parseWebhook(JSON.parse(new TextDecoder().decode(body)), env.PHONE_NUMBER_ID);
    for (const message of messages) {
      const customer = message.from.userId ?? message.from.phone!;
      await env.CONVERSATIONS.getByName(customer).receive(message);
    }
    return new Response("OK");
  },
} satisfies ExportedHandler<Env>;
