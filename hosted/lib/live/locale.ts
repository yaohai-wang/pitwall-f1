import type {Locale} from '../domain';
import {teamSlug,type LiveSnapshot,type Person,type Constructor,type Race} from './types';

// Display names only: source IDs, hashes, results and cached analysis are never rewritten.
const teamNames:Record<string,[string,string]>={
 'mclaren':['迈凯伦','McLaren'],'mercedes':['梅赛德斯','Mercedes'],'ferrari':['法拉利','Ferrari'],'red-bull':['红牛','Red Bull'],
 'racing-bulls':['红牛二队','Racing Bulls'],'alpine':['阿尔派','Alpine'],'haas':['哈斯','Haas'],'audi':['奥迪','Audi'],
 'williams':['威廉姆斯','Williams'],'aston-martin':['阿斯顿·马丁','Aston Martin'],'cadillac':['凯迪拉克','Cadillac'],
};
const drivers:Record<string,string>={antonelli:'安东内利',russell:'拉塞尔',hamilton:'汉密尔顿',max_verstappen:'维斯塔潘',leclerc:'勒克莱尔',norris:'诺里斯',piastri:'皮亚斯特里',hadjar:'哈贾尔',lawson:'劳森',gasly:'加斯利',arvid_lindblad:'林德布拉德',colapinto:'科拉平托',bearman:'比尔曼',hulkenberg:'霍肯伯格',bortoleto:'博托莱托',ocon:'奥康',alonso:'阿隆索',sainz:'塞恩斯',albon:'阿尔本',tsunoda:'角田裕毅',stroll:'斯托尔',bottas:'博塔斯',perez:'佩雷兹'};
const races:Record<string,string>={'Australian Grand Prix':'澳大利亚大奖赛','Chinese Grand Prix':'中国大奖赛','Japanese Grand Prix':'日本大奖赛','Miami Grand Prix':'迈阿密大奖赛','Canadian Grand Prix':'加拿大大奖赛','Monaco Grand Prix':'摩纳哥大奖赛','Barcelona Grand Prix':'巴塞罗那大奖赛','Austrian Grand Prix':'奥地利大奖赛','British Grand Prix':'英国大奖赛','Belgian Grand Prix':'比利时大奖赛','Hungarian Grand Prix':'匈牙利大奖赛','Dutch Grand Prix':'荷兰大奖赛','Italian Grand Prix':'意大利大奖赛','Spanish Grand Prix':'西班牙大奖赛','Azerbaijan Grand Prix':'阿塞拜疆大奖赛','Bahrain Grand Prix in Malaysia':'巴林大奖赛（马来西亚）','Singapore Grand Prix':'新加坡大奖赛','United States Grand Prix':'美国大奖赛','Mexico City Grand Prix':'墨西哥城大奖赛','Brazilian Grand Prix':'巴西大奖赛','Las Vegas Grand Prix':'拉斯维加斯大奖赛','Qatar Grand Prix':'卡塔尔大奖赛','Abu Dhabi Grand Prix':'阿布扎比大奖赛'};
const circuits:Record<string,string>={'Albert Park Grand Prix Circuit':'阿尔伯特公园赛道','Shanghai International Circuit':'上海国际赛车场','Suzuka Circuit':'铃鹿赛道','Miami International Autodrome':'迈阿密国际赛道','Circuit Gilles Villeneuve':'吉勒·维伦纽夫赛道','Circuit de Monaco':'摩纳哥赛道','Circuit de Barcelona-Catalunya':'巴塞罗那—加泰罗尼亚赛道','Red Bull Ring':'红牛环赛道','Silverstone Circuit':'银石赛道','Circuit de Spa-Francorchamps':'斯帕—弗朗科尔尚赛道','Hungaroring':'亨格罗宁赛道','Circuit Park Zandvoort':'赞德沃特赛道','Autodromo Nazionale di Monza':'蒙扎国家赛车场','Madring':'马德里赛道','Baku City Circuit':'巴库城市赛道','Sepang International Circuit':'雪邦国际赛车场','Marina Bay Street Circuit':'滨海湾街道赛道','Circuit of the Americas':'美洲赛道','Autódromo Hermanos Rodríguez':'罗德里格斯兄弟赛道','Autódromo José Carlos Pace':'若泽·卡洛斯·帕塞赛道','Las Vegas Strip Street Circuit':'拉斯维加斯大道街道赛道','Lusail International Circuit':'卢赛尔国际赛车场','Yas Marina Circuit':'亚斯码头赛道'};
const bases:Record<string,string>={WOKING:'沃金',BRACKLEY:'布拉克利','MILTON KEYNES':'米尔顿凯恩斯',MARANELLO:'马拉内罗',GROVE:'格罗夫',FAENZA:'法恩扎',SILVERSTONE:'银石',KANNAPOLIS:'坎纳波利斯',HINWIL:'欣维尔',ENSTONE:'恩斯通'};
export const teamName=(id:string,locale:Locale,fallback?:string)=>teamNames[teamSlug(id)]?.[locale==='zh'?0:1]??fallback??(locale==='zh'?'车队名称待译':id);
export const teamAbbreviation=(id:string,locale:Locale)=>locale==='zh'?({'mercedes':'梅赛德斯','aston-martin':'阿斯顿','racing-bulls':'红牛二队'} as Record<string,string>)[teamSlug(id)]??teamName(id,locale):teamName(id,locale);
export const raceName=(name:string,locale:Locale)=>locale==='zh'?(races[name]??(/[\u3400-\u9fff]/.test(name)?name:'分站名称待译')):name;
export const baseName=(base:string,locale:Locale)=>locale==='zh'?(bases[base]??'车队基地'):base;
export const roundName=(round:string|number,locale:Locale)=>locale==='zh'?`第 ${round} 站`:`R${round}`;
export const displayTime=(value:string,locale:Locale)=>`${value.replace('T',' ').slice(0,19)} ${locale==='zh'?'世界协调时':'UTC'}`;
export const contenderName=(id:string,name:string,locale:Locale)=>locale==='en'?name:drivers[id]??teamNames[teamSlug(id)]?.[0]??'参赛者名称待译';
export function localizedText(text:string,locale:Locale){if(locale==='en')return text;return text.replace(/Racing Bulls/g,'红牛二队').replace(/Formula 1|\bF1\b/g,'一级方程式').replace(/\bFIA\b/g,'国际汽联').replace(/\bHalo\b/gi,'座舱防护架').replace(/\bAI\b/g,'人工智能').replace(/两片式 SM 配置/g,'两片式配置');}
export function localizedSnapshot(snapshot:LiveSnapshot,locale:Locale):LiveSnapshot{
 if(locale==='en')return snapshot;
 const person=(p:Person):Person=>({...p,givenName:'',familyName:drivers[p.driverId]??'车手姓名待译'});
 const constructor=(c:Constructor):Constructor=>({...c,name:teamName(c.constructorId,locale)});
 const status=(s:string)=>({Finished:'完赛',Retired:'退赛',Lapped:'被套圈','Did not start':'未发车'} as Record<string,string>)[s]??(/^\+\d+ Laps?$/.test(s)?s.replace(/Laps?/,'圈'):'状态待译');
 const race=(r:Race):Race=>({...r,raceName:raceName(r.raceName,locale),Circuit:{...r.Circuit,circuitName:circuits[r.Circuit.circuitName]??'赛道名称待译'},...Object.fromEntries((['Results','SprintResults'] as const).filter(k=>r[k]).map(k=>[k,r[k]!.map(x=>({...x,Driver:person(x.Driver),Constructor:constructor(x.Constructor),positionText:({R:'退赛',D:'取消资格',W:'退出',N:'未列名次',F:'未获资格'} as Record<string,string>)[x.positionText]??x.positionText,status:status(x.status)}))]))});
 const data=snapshot.data;return {...snapshot,data:{...data,schedule:data.schedule.map(race),races:data.races.map(race),sprints:data.sprints.map(race),drivers:data.drivers.map(d=>({...d,Driver:person(d.Driver),Constructors:d.Constructors.map(constructor)})),constructors:data.constructors.map(c=>({...c,Constructor:constructor(c.Constructor)}))},prediction:{...snapshot.prediction,drivers:snapshot.prediction.drivers.map(p=>({...p,name:contenderName(p.id,p.name,locale)})),constructors:snapshot.prediction.constructors.map(p=>({...p,name:teamName(p.id,locale,p.name)}))}};
}
