import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: {
          ANTHROPIC_API_KEY: "test-key",
          WHATSAPP_TOKEN: "test-token",
          WHATSAPP_APP_SECRET: "test-secret",
          WHATSAPP_VERIFY_TOKEN: "test-verify",
          PHONE_NUMBER_ID: "111",
          STAFF_PHONE: "218900000000",
        },
      },
    }),
  ],
});
