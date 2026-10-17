import type {Metadata} from 'next';
import './globals.css';
import AutoRefresh from '@/components/AutoRefresh';
export const metadata:Metadata={title:{default:'PITWALL INTELLIGENCE · 围场智析',template:'%s · PITWALL'},icons:{icon:'/favicon.svg'},description:'A bilingual, illustrated motorsport experience. Original 2D art and clearly labeled demonstration data.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh" data-scroll-behavior="smooth" suppressHydrationWarning><body><AutoRefresh/>{children}</body></html>;}
