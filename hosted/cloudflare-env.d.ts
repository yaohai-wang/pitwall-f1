declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    ASSISTANT_ENABLED?: string;
    PIPELINE?: Queue;
    BUCKET?: R2Bucket;
    UPDATE_TOKEN?: string;
    ASSISTANT_SIGNING_SECRET?: string;
    ASSISTANT_WEB_ENABLED?: string;
    ASSISTANT_SITE_ENABLED?: string;
    ASSISTANT_ORIGIN?: string;
    OPENAI_API_KEY?: string;
    OPENAI_BILLING_CONFIRMED?: string;
  }
}
