const {test}: typeof import('node:test') = require('node:test');
const assert: typeof import('node:assert/strict') = require('node:assert/strict');
const {readFileSync}: typeof import('node:fs') = require('node:fs');
const {join}: typeof import('node:path') = require('node:path');
const vm: typeof import('node:vm') = require('node:vm');

type MarkRow={dataset:{markId:string}};
type QuestRow={dataset:{key:string,mark:string},isConnected:boolean};
type Change={q:QuestRow,kind:'failed'|'done'|'not'};
type SearchRow={querySelector:()=>{textContent:string}};
type Modules={
  LoadState:{
    rendered(data:{save:{file:string},engine:{session:number}}):void;
    begin(kind:'Loading'|'Reloading'):boolean;
    start(name:string,fast:boolean):boolean;
    settle(outcome:'cancel'|'success'):void;
  };
  SaveComparison:{update(data:ReturnType<typeof save>,refresh?:boolean):void};
  TrackerSearch:{
    query(value:string):(row:SearchRow)=>boolean;
    setPlugins(plugins:{full:string[],light:string[]}):void;
    setName(row:SearchRow,name:string):void;
  };
  notDoneCsv:()=>{count:number,text:string};
};

function save(number:number,name='Alice'){
  return {save:{number},player:{name},categories:{quests:{unknown:['unknown','confirmed']}}};
}

function load<K extends keyof Modules>(files:string[],context:Record<string,unknown>,name:K):Modules[K]{
  const source=['dom',...files].map(file=>readFileSync(join(__dirname,'../.ste-js/web/ts',file+'.js'),'utf8')).join('\n');
  return vm.runInNewContext(source+'\n;'+name,context);
}

test('Mark all ignores loading and reloading, then works after cancel and success',()=>{
  const marks=new Set<string>();
  let click:()=>void=()=>assert.fail('missing mark all handler');
  let refreshes=0;
  const rows=['a','b'].map(markId=>({dataset:{markId},querySelector:()=>({})}));
  const header={insertBefore(){},querySelector:()=>null};
  const block={querySelector:(selector:string)=>selector==='.ma'?null:header,querySelectorAll:()=>rows};
  const document={
    querySelector:()=>null,querySelectorAll:()=>[block],
    createElement:()=>({addEventListener:(_:string,handler:(event:{stopPropagation():void})=>void)=>{click=()=>handler({stopPropagation(){}})}})
  };
  const state=load(['load-state','optional-quests'],{
    window:{},document,HIDDEN_PANELS:[],MARK_DONE:marks,UIAnimations:{play(){}},
    isMarkDone:(q:MarkRow)=>marks.has(q.dataset.markId),refreshMarks:()=>refreshes++
  },'LoadState');
  state.rendered({save:{file:'one.ess'},engine:{session:1}});
  assert.ok(state.begin('Loading'));
  click();
  state.start('two.ess',true);
  click();
  assert.equal(refreshes,0);
  assert.equal(marks.size,0);
  state.settle('cancel');
  click();
  assert.equal(marks.size,2);
  assert.ok(state.begin('Reloading'));
  click();
  assert.equal(refreshes,1);
  assert.equal(marks.size,2);
  state.settle('success');
  click();
  assert.equal(refreshes,2);
  assert.equal(marks.size,0);
});

test('rules use tracker codes and preserve compound target keys',()=>{
  const row={RuleID:'test',SourceType:'QUST',SourcePlugin:'Skyrim.esm',SourceEditorID:'MQ1',
    SourceLocalID:'000001',SourceKey:'MQ1',Condition:'done',Stage:'',TargetType:'LCTN',
    TargetKeys:'A|B~C',TargetStatus:'alternative',TargetCount:'exclude'};
  const window:{SteRules?:{
    compile(rows:(typeof row)[]):{source:string,target:string,targets:string[]}[];
    TYPES:Record<string,string>;
  }}={};
  vm.runInNewContext(readFileSync(join(__dirname,'../.ste-js/web/rules.js'),'utf8'),{window});
  assert.ok(window.SteRules);
  const {compile,TYPES}=window.SteRules;
  const [rule]=compile([row]);
  assert.equal(rule.source,'quests');
  assert.equal(rule.target,'locations');
  assert.deepEqual([...rule.targets],['A|B','C']);
  assert.equal(TYPES.WOOP,'shouts');
  assert.equal(TYPES.COLL,'collectibles');
  assert.throws(()=>compile([{...row,SourceType:'QUEST'}]),/SourceType/);
  assert.throws(()=>compile([{...row,TargetType:'REFR'}]),/TargetType/);
});

test('F5 skips unknown, detached and manual entries and prioritizes failure',()=>{
  const rows=['gain','loss','failed','unknown','manual','hidden','confirmed'].map(key=>({
    dataset:{key,mark:key==='manual'?'1':''},isConnected:true
  }));
  const done=new Set(['loss']),failed=new Set<string>();
  let items:Change[]=[];
  let action:'show'|'clear'|'render'|undefined;
  const panel={show(list:Change[]){items=list;action='show'},clear(){action='clear'},render(){action='render'}};
  const comparison=load(['comparison'],{
    window:{ProgressChanged:panel},ORDER_ROWS:{quests:rows},questKey:(q:QuestRow)=>q.dataset.key,
    QUEST_FAILED:failed,QUEST_DONE:done,ruleEffect:(_:string,q:QuestRow)=>q.dataset.key==='confirmed'?{status:'done'}:null
  },'SaveComparison');
  comparison.update(save(1));
  assert.equal(action,'clear');
  done.clear();
  for(const key of ['gain','unknown','manual','hidden','confirmed'])done.add(key);
  rows[5].isConnected=false;
  failed.add('failed');
  comparison.update(save(2));
  assert.deepEqual(Array.from(items,x=>x.q.dataset.key+':'+x.kind),['failed:failed','gain:done','confirmed:done','loss:not']);
  done.delete('gain');
  comparison.update(save(2),true);
  assert.equal(action,'render');
  comparison.update(save(3));
  assert.equal(items.length,0);
  comparison.update(save(3));
  assert.equal(action,'clear');
  comparison.update(save(4,'Bob'));
  assert.equal(action,'clear');
});

test('local IDs collide, full IDs follow the current full and light order',()=>{
  const a={querySelector:()=>({textContent:'North'})},b={querySelector:()=>({textContent:'South'})};
  const records=[{Key:'a',MarkerIDs:'Base.esm:000ABC~Base.esm:000123'},
    {_Key:'mod:b',Plugin:'Light.esl',LocalID:'000abc',EditorID:'OtherWord',AlternateCandidates:'Extra.esp:045678=AltWord'}];
  const search=load(['search'],{window:{__STE_TRACKER_ROWS__:{test:records}},
    ROW_BY_KEY:{test:new Map([['a',a],['mod:b',b]])}},'TrackerSearch');
  const hits=(v:string)=>[a,b].filter(search.query(v));
  assert.deepEqual(hits('000abc'),[a,b]);
  assert.deepEqual(hits('05000abc'),[]);
  search.setPlugins({full:['BASE.ESM','Extra.esp'],light:['Light.esl']});
  assert.deepEqual(hits('0x00000abc'),[a]);
  assert.deepEqual(hits('fe000abc'),[b]);
  assert.deepEqual(hits('01045678'),[b]);
  assert.deepEqual(hits('00000123'),[a]);
  assert.deepEqual(hits('altword'),[b]);
  search.setPlugins({full:['Extra.esp','Base.esm'],light:['first.esl','light.esl']});
  assert.deepEqual(hits('00000abc'),[]);
  assert.deepEqual(hits('fe000abc'),[]);
  assert.deepEqual(hits('fe001abc'),[b]);
  assert.deepEqual(hits('01000abc'),[a]);
  search.setName(a,'Север');
  assert.deepEqual(hits('сев'),[a]);
  assert.deepEqual(hits('north'),[a]);
});

test('CSV preserves quoting, order, UTF-8 signature, CRLF and category labels',()=>{
  const row=(key:string,status:string)=>({
    dataset:{key,mark:status==='mark'?'1':''},parentElement:{closest:()=>null},
    querySelectorAll:()=>[{dataset:{status}}],
    querySelector:(s:string)=>s==='.q-n'?{textContent:'Имя; "A"'}:null
  });
  const panels:Record<string,string[]>={skyrim:['failed','done','not','mark'],locations:['notdiscovered'],spells:['not'],shouts:['not']};
  const document={getElementById:()=>({}),querySelector(selector:string){
    const tab=selector.split('"')[1];
    if(!panels[tab])return null;
    return {textContent:tab,querySelectorAll:()=>panels[tab].map(k=>row(k,k))};
  }};
  const csv=load(['filters','export'],{document,ST:{failed:{label:'Failed'},mark:{label:'Mark'}},isMarkDone:()=>false},'notDoneCsv')();
  assert.equal(csv.count,6);
  assert.equal(csv.text,['\ufeffTab;Block;Name;ID;Status',
    'skyrim;;"Имя; ""A""";failed;Failed','skyrim;;"Имя; ""A""";not;Not done',
    'skyrim;;"Имя; ""A""";mark;Mark','spells;;"Имя; ""A""";not;Not obtained',
    'shouts;;"Имя; ""A""";not;Not learned','locations;;"Имя; ""A""";notdiscovered;Not discovered',''].join('\r\n'));
});
