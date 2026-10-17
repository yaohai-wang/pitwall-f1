import {redirect} from 'next/navigation';
import {cookies} from 'next/headers';
export default async function Index(){const locale=(await cookies()).get('pitwall-locale')?.value;redirect(locale==='en'?'/en':'/zh');}
