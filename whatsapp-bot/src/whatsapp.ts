import { z } from "zod";

/**
 * Customers with a WhatsApp username may have no visible phone number, so an
 * address can carry a phone, a business-scoped user ID, or both.
 */
export interface Address {
  phone?: string | undefined;
  userId?: string | undefined;
}

export interface IncomingMessage {
  id: string;
  from: Address;
  text: string;
}

export type Outgoing =
  | { type: "text"; to: Address; body: string }
  | { type: "template"; to: Address; name: string; language: string; variable: string };

const messageSchema = z.looseObject({
  id: z.string(),
  type: z.string(),
  from: z.string().optional(),
  from_user_id: z.string().optional(),
  text: z.object({ body: z.string() }).optional(),
  image: z.object({ caption: z.string().optional() }).optional(),
  video: z.object({ caption: z.string().optional() }).optional(),
  button: z.object({ text: z.string() }).optional(),
});

const webhookSchema = z.object({
  entry: z.array(
    z.object({
      changes: z.array(
        z.object({
          field: z.string(),
          value: z.looseObject({
            metadata: z.object({ phone_number_id: z.string() }).optional(),
            messages: z.array(z.unknown()).optional(),
            statuses: z.array(z.unknown()).optional(),
          }),
        }),
      ),
    }),
  ),
});

const failedStatusSchema = z.object({
  id: z.string(),
  status: z.literal("failed"),
  errors: z.array(z.looseObject({ code: z.number(), title: z.string().optional() })).optional(),
});

const PLACEHOLDERS: Record<string, string> = {
  audio: "[رسالة صوتية]",
  image: "[صورة]",
  video: "[فيديو]",
  document: "[ملف]",
  sticker: "[ملصق]",
  location: "[موقع]",
  contacts: "[جهة اتصال]",
};

function messageText(m: z.infer<typeof messageSchema>): string | null {
  if (m.text) return m.text.body;
  if (m.button) return m.button.text;
  const placeholder = PLACEHOLDERS[m.type];
  if (!placeholder) return null; // reactions, system notices, etc. need no reply
  const caption = m.image?.caption ?? m.video?.caption;
  return caption ? `${placeholder} ${caption}` : placeholder;
}

/** Pulls customer messages out of a webhook payload; logs failed deliveries. */
export function parseWebhook(payload: unknown, phoneNumberId: string): IncomingMessage[] {
  const parsed = webhookSchema.safeParse(payload);
  if (!parsed.success) {
    console.warn(JSON.stringify({ event: "unrecognized_webhook" }));
    return [];
  }

  const incoming: IncomingMessage[] = [];
  for (const { field, value } of parsed.data.entry.flatMap((e) => e.changes)) {
    if (field !== "messages" || value.metadata?.phone_number_id !== phoneNumberId) continue;

    for (const raw of value.statuses ?? []) {
      const status = failedStatusSchema.safeParse(raw);
      if (status.success) {
        console.error(
          JSON.stringify({
            event: "delivery_failed",
            id: status.data.id,
            errors: status.data.errors?.map(({ code, title }) => ({ code, title })),
          }),
        );
      }
    }

    for (const raw of value.messages ?? []) {
      const m = messageSchema.safeParse(raw);
      if (!m.success || (!m.data.from && !m.data.from_user_id)) {
        console.warn(JSON.stringify({ event: "unrecognized_message" }));
        continue;
      }
      const text = messageText(m.data);
      if (text === null) continue;
      incoming.push({
        id: m.data.id,
        from: { phone: m.data.from, userId: m.data.from_user_id },
        text,
      });
    }
  }
  return incoming;
}

export async function verifySignature(
  body: ArrayBuffer,
  header: string | null,
  appSecret: string,
): Promise<boolean> {
  const hex = header?.match(/^sha256=([0-9a-f]{64})$/i)?.[1];
  if (!hex) return false;
  const signature = Uint8Array.from(hex.match(/../g)!, (byte) => parseInt(byte, 16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify("HMAC", key, signature, body);
}

async function post(env: Env, body: object): Promise<void> {
  const response = await fetch(
    `https://graph.facebook.com/${env.GRAPH_VERSION}/${env.PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
      signal: AbortSignal.timeout(15_000),
    },
  );
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`WhatsApp API ${response.status}: ${text.slice(0, 500)}`);
  }
}

export function send(env: Env, message: Outgoing): Promise<void> {
  const address = {
    recipient_type: "individual",
    ...(message.to.phone ? { to: message.to.phone } : { recipient: message.to.userId }),
  };
  if (message.type === "text") {
    // 4096 characters is WhatsApp's limit for a text message.
    return post(env, { ...address, type: "text", text: { body: message.body.slice(0, 4096) } });
  }
  return post(env, {
    ...address,
    type: "template",
    template: {
      name: message.name,
      language: { code: message.language },
      components: [{ type: "body", parameters: [{ type: "text", text: message.variable }] }],
    },
  });
}

/** Blue ticks plus "typing…" while Claude writes. */
export function showTyping(env: Env, messageId: string): Promise<void> {
  return post(env, {
    status: "read",
    message_id: messageId,
    typing_indicator: { type: "text" },
  });
}
