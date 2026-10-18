declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    ASSISTANT_ENABLED?: string;
    PIPELINE?: Queue;
    BUCKET?: R2Bucket;
    UPDATE_TOKEN?: string;
    ASSISTANT_SIGNING_SECRET?: string;
  }
}
