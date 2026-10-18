// One model for all NEW generated text. Historical records retain their model.
export const AI_MODEL = process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna';
export const LEGACY_AI_MODEL = '@cf/qwen/qwen3-30b-a3b-fp8';
export const AI_DAILY_LIMIT = 8;
export const openAIConfigured = () => process.env.ASSISTANT_CLOUD_ONLY !== 'true' && !!process.env.OPENAI_API_KEY?.trim() && process.env.OPENAI_BILLING_CONFIRMED === 'true';
