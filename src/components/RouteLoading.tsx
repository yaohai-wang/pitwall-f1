'use client';
import {useLocale} from 'next-intl';
import RaceLoader from './RaceLoader';
import type {Locale} from '@/lib/domain';
export default function RouteLoading(){return <RaceLoader locale={useLocale() as Locale}/>;}
