import type {NextConfig} from 'next';
// Vinext detects i18n/request.ts without the Next.js SWC plugin.
const config: NextConfig = {devIndicators: false};
export default config;
