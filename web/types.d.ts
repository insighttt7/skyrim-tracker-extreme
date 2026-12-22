type Dict<T> = Record<string,T>
type TableRow = Dict<string>
type Addon = {id:string, name:string, plugin:string, tag?:string, version?:string, author?:string, error?:string, requires?:string[]}
type Plugins = {full:string[], light:string[]}
type Calendar = {year:number,month:number,day:number,daysPassed:number,hour:number}
type PlayerData = {name:string,location?:string,race?:string,level?:number,playtime?:string,calendar?:Calendar|null,xp?:number,xpMax?:number} & Partial<Record<'health'|'healthMax'|'stamina'|'staminaMax'|'magicka'|'magickaMax',number|null>>
type StorageHit = {house:string,plugin:string,localID?:string,cellFormID?:string,count:number}
type Stat = {name:string,value:number,category?:number}
type Favorite = {name:string,uses?:number}
type Statistics = {misc?:Stat[]|null,favorites?:Partial<Record<'weapon'|'spell'|'school'|'shout',Favorite|null>>|null}
type Facts = {done?:string[],failed?:string[],unknown?:string[],counts?:Dict<number>,known?:Dict<string>}
type RuleFact = {done?:boolean|null,failed?:boolean|null,stage?:number|null}
type SaveData = {
  format:'skyrim-tracker/2'
  player: PlayerData
  save: {file:string,version:number,number:number,formVersion:number}
  plugins: Plugins
  categories: Dict<Facts>
  ruleFacts?:Dict<RuleFact>
  questStages?:Dict<number[]|null>
  questStageStates?:Dict<{stage:number,status:number}[]>
  storage?:Dict<Dict<StorageHit[]>>
  addons?:{active:string[],hidden:Dict<string[]>}
  stats?: Statistics|null
  engine?: Engine
}
type Engine = import('./ipc').Engine & {rows:Dict<Dict<RowState>>;totals:Dict<CountPair>}
type RowState = import('./ipc').RowProgress
type CountPair = [number,number]
type Change = {q:HTMLElement,kind:string}
type RuleTarget = {key:string,addon:string,rawKey:string,plugin:string}
type Rule = {owner:string,id:string,source:string,plugin:string,local:string,key:string,condition:string,stage:string|number,target:string,targets:string[],status:string,count:string}
type Effects = Dict<Dict<{status:string,count:string}>>
type RuleModel = Dict<RuleTarget[]>
type LanguageRow = string | {name:string,search:string}
type Translations = Dict<Dict<LanguageRow>>
type Language = {code:string,name:string,rows:Translations}
type Filter = {k:string,l:string}
type Chip = {label:string,icon:string}
type Badge = {name:string,english:string,editors:string}
type ShellSettings = import('./ipc').PageSettings
type Bridge = {
  core:{invoke:import('./ipc').Invoke}
  event:{listen(name:'ste-load',handler:(e:{payload:import('./ipc').LoadEvent})=>void):Promise<()=>void>}
}
interface Window {
  __STE_SETTINGS__:Partial<ShellSettings>
  __STE_ADDONS__:Addon[]
  __STE_SEARCH__?:Dict<Dict<{english:string,editors:string,local:number[],details?:string,stages?:string[]}>>
  __STE_LANGS__:Language[]
  __STE_RULE_ROWS__:TableRow[]
  __STE_TRACKER_ROWS__:Dict<TableRow[]>
  __QUEST_TAGS__:{optional:string[],alternative:string[]}
  __STE_TABLES__:Dict<string>
  __STE_VERSION__:string
  __STE_SCALE__:number
  __STE_ZOOM__:number
  __TAURI__:Bridge
  STE_BG_READY:Promise<unknown>
  steBgReady:typeof bgReady
  zoomRatio:()=>number
  completion:()=>{D:number,T:number,p:number}
  setLanguage:(code:string)=>void
  currentLanguage:()=>string
  setCompactRows:(on:boolean)=>void
  refreshSticky:()=>void
  syncMiniProfile:()=>void
  updTownsfolk:()=>void
  TrackerLoader:typeof TrackerLoader
  TrackerData:{load:(data:SaveData|null,quiet?:boolean)=>void,clear:()=>void}
  TrackerPlugins:{set:(list:string[]|null,plugins?:Plugins|null)=>void,hidden:()=>number,audit:()=>unknown}
  TrackerStatistics:{update:(data:SaveData|null)=>void}
  SaveDetails:{show:()=>void,hide:()=>void,canOpen:()=>boolean,update:(d:SaveData|null)=>void,setLanguage:(names:Translations,lang:string)=>void}
  Settings:{show:()=>void,hide:()=>void,refresh:()=>void,reloading:boolean,langList:HTMLElement}
  ProgressChanged:{show:(items:Change[],from:number)=>void,open:()=>void,clear:()=>void,render:()=>void,hide:()=>void,has:()=>boolean}
  SteRules: {compile:(rows:TableRow[])=>Rule[],evaluate:(rules:Rule[],data:SaveData|null,rows:RuleModel)=>{effects:Effects,errors:string[]},matches:(r:Rule,f:RuleFact)=>boolean,anchor:(r:Rule,d:SaveData|null,m:RuleModel)=>RuleFact,fullId:(r:Rule)=>string,TYPES:Dict<string>}
  SteApp: ReturnType<typeof createSaveBridge> & {
    settingsSaved:(ok:boolean)=>void
    ruleErrors:(messages:string[])=>void
    openData:()=>Promise<string>
    openNexus:()=>void
    exportCsv:(name:string, source:import('./ipc').CsvSource)=>Promise<[string,number]>
  }
}
