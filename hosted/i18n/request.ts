import {getRequestConfig} from 'next-intl/server';
import {messages} from '@/lib/i18n';
export default getRequestConfig(async ({requestLocale})=>{const requested=await requestLocale;const locale=requested==='en'?'en':'zh';return {locale,messages:messages[locale],timeZone:'UTC'};});
