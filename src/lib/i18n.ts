import zh from '../../messages/zh.json';
import en from '../../messages/en.json';
import type {Locale} from './domain';
export const messages={zh,en};
export function dictionary(locale:Locale){return messages[locale];}
export function localePath(locale:Locale,path:string){return `/${locale}${path}`;}
export function switchLocale(path:string,locale:Locale,search:string){return path.replace(/^\/(zh|en)(?=\/|$)/,`/${locale}`)+search;}
