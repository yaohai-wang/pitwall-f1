export const AI_MODEL='gpt-6-luna';
export const openAIConfigured=()=>!!process.env.OPENAI_API_KEY?.trim()&&process.env.OPENAI_BILLING_CONFIRMED==='true';
