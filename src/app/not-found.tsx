'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
export default function NotFound(){const locale=usePathname().split('/')[1]==='en'?'en':'zh',zh=locale==='zh';return <main className="page-container unavailable"><div className="eyebrow">404 / {zh?'偏离赛道':'OFF THE RACING LINE'}</div><h1>{zh?'回到发车区。':'BACK TO THE GRID.'}</h1><p>{zh?'页面不存在':'Page not found'}</p><Link className="primary-button" href={`/${locale}/home`}>{zh?'返回围场':'Back to the grid'} →</Link></main>;}
