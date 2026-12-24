import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { systemPrompt } from "./prompt";

export interface Handoff {
  summary: string;
  city?: string | undefined;
}

export interface Reply {
  text: string;
  handoffs: Handoff[];
}

export type Turn = { role: "user" | "assistant"; content: string };

/** Claude answered, but there is nothing usable to send. Retrying won't help. */
export class NoReplyError extends Error {}

export async function generateReply(env: Env, turns: Turn[]): Promise<Reply> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 60_000 });
  const model: string = env.CLAUDE_MODEL;
  const canNotifyStaff = Boolean(env.STAFF_PHONE);

  // Collected here and sent by the caller only once the reply is saved, so a
  // retried run can't alert staff twice.
  const handoffs: Handoff[] = [];
  const notifyStaff = betaZodTool({
    name: "notify_staff",
    description:
      "Alert a shop employee on WhatsApp that this customer needs a person. The customer's number is attached automatically.",
    inputSchema: z.object({
      summary: z
        .string()
        .describe("ملخص قصير بالعربي للموظف: شن يبي الزبون، وأي جهاز، وأي تفاصيل قالها"),
      city: z.string().optional().describe("مدينة الزبون لو ذكرها"),
    }),
    run: (input) => {
      handoffs.push(input);
      return "تم تبليغ الموظف.";
    },
  });

  const message = await client.beta.messages.toolRunner({
    model,
    max_tokens: 16_000,
    max_iterations: 4,
    // Short retail chat: low effort keeps replies quick and cheap.
    output_config: { effort: "low" },
    cache_control: { type: "ephemeral" },
    system: systemPrompt(canNotifyStaff),
    tools: canNotifyStaff ? [notifyStaff] : [],
    messages: turns,
    // If a safety classifier declines by mistake, retry on another model.
    // Haiku has no server-side fallback.
    ...(model.includes("haiku")
      ? {}
      : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
  });

  console.log(
    JSON.stringify({
      event: "claude_reply",
      model: message.model,
      stop_reason: message.stop_reason,
      input_tokens: message.usage.input_tokens,
      cache_read: message.usage.cache_read_input_tokens,
      output_tokens: message.usage.output_tokens,
    }),
  );

  const text = message.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("")
    .trim();
  if (message.stop_reason !== "end_turn" || !text) {
    throw new NoReplyError(`no usable reply (stop_reason=${message.stop_reason})`);
  }
  return { text, handoffs };
}
