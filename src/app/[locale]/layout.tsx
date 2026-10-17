import {NextIntlClientProvider} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {Suspense} from 'react';
import {AssistantProvider} from '@/components/assistant/Assistant';
import {enabled} from '@/lib/assistant/context';
import {messages} from '@/lib/i18n';
export default async function LocaleLayout({children,params}:{children:React.ReactNode;params:Promise<{locale:string}>}){const {locale}=await params;if(locale!=='zh'&&locale!=='en')notFound();setRequestLocale(locale);return <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="UTC">{enabled()?<Suspense fallback={children}><AssistantProvider>{children}</AssistantProvider></Suspense>:children}</NextIntlClientProvider>;}
