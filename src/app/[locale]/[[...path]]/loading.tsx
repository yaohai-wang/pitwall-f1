import {isRealMode} from '@/lib/live/repository';
import RouteLoading from '@/components/RouteLoading';
export default function Loading(){return isRealMode()?<RouteLoading/>:null;}
