export interface Person {driverId:string;givenName:string;familyName:string;permanentNumber?:string;code?:string}
export interface Constructor {constructorId:string;name:string}
export interface Result {position:string;positionText:string;points:string;Driver:Person;Constructor:Constructor;status:string;grid:string;Time?:{millis?:string;time:string};FastestLap?:{rank:string;lap:string;Time?:{time:string}}}
export interface QualifyingResult {position:string;Driver:Person;Constructor:Constructor}
export interface Race {QualifyingResults?:QualifyingResult[];season:string;round:string;raceName:string;date:string;time?:string;url:string;Circuit:{circuitName:string;Location:{country:string;locality:string}};Sprint?:{date:string;time?:string};Results?:Result[];SprintResults?:Result[]}
export interface DriverStanding {position:string;points:string;wins:string;Driver:Person;Constructors:Constructor[]}
export interface ConstructorStanding {position:string;points:string;wins:string;Constructor:Constructor}
export interface LiveData {season:number;round:number;fetchedAt:string;asOf:string;sourceId:string;sourceUrls:string[];qualifying?:Race[];schedule:Race[];races:Race[];sprints:Race[];drivers:DriverStanding[];constructors:ConstructorStanding[]}
export interface PredictionRow {id:string;name:string;teamId:string;points:number;probability:number;samplingError:number;interval:[number,number];mean:number;active:boolean}
export interface Prediction {modelVersion:string;ruleVersion:string;seed:number;simulations:number;asOf:string;generatedAt:string;sourceId:string;remainingRaces:number;remainingSprints:number;drivers:PredictionRow[];constructors:PredictionRow[];unresolvedDrivers:number;unresolvedConstructors:number;backtest:{races:number;brier:number;logLoss:number;uniformBrier:number;uniformLogLoss:number};status:'experimental'|'complete'}
export interface LiveSnapshot {historicalForecast?:{hash:string;modelVersion:string;sourceId:string;asOf:string};schemaVersion:1;data:LiveData;prediction:Prediction;hash:string}
export function teamSlug(id:string){return ({red_bull:'red-bull',aston_martin:'aston-martin',rb:'racing-bulls',racing_bulls:'racing-bulls'} as Record<string,string>)[id]??id.replaceAll('_','-');}
export function driverName(driver:Person){return `${driver.givenName} ${driver.familyName}`.trim();}
