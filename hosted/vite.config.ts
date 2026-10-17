import vinext from 'vinext';
import {defineConfig} from 'vite';
import {cloudflare} from '@cloudflare/vite-plugin';
import {navigationCompat} from './build/navigation-compat';
// Owner's Cloudflare account; independent of Sites hosting.
export default defineConfig({plugins:[navigationCompat(),vinext(),cloudflare({viteEnvironment:{name:'rsc',childEnvironments:['ssr']},inspectorPort:false})]});
