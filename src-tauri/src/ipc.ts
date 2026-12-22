// ordinary opens subscribe before invoking rust so the first progress event cannot be lost
function createSaveBridge(tauri:()=>Bridge,loader:()=>typeof TrackerLoader,settingsSaved:(ok:boolean)=>void){
  let active:number|null=null,sequence=0;
  const kinds=new Set(['read','not_save','corrupt','category','table','unknown','stale']);
  const stage=(i:number)=>Number.isInteger(i)&&i>=0&&i<14;
  const object=(x:unknown)=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const failure=(kind='unknown',stage=0)=>({kind,stage});

  function decode(reply:Extract<import('../../web/ipc').LoadReply,{status:'ready'}>){
    const data:SaveData=JSON.parse(reply.json);
    const engine=data?.engine;
    if(data?.format!=='skyrim-tracker/2'||!object(data.player)||!object(data.save)||
       !object(data.categories)||!Array.isArray(data.plugins?.full)||!Array.isArray(data.plugins?.light)||
       !Number.isInteger(reply.session)||reply.session<=0||engine?.session!==reply.session||
       !object(engine.rows)||!object(engine.totals)||!object(engine.panels)||!object(engine.storageKeys)||
       !Array.isArray(engine.blocks)||!Array.isArray(engine.forms)||!Array.isArray(engine.errors)||
       !(engine.comparison===null||Array.isArray(engine.comparison?.items)))throw failure();
    return data;
  }

  async function load(request:import('../../web/ipc').LoadRequest){
    if(active!==null)throw failure('busy');
    const operation=++sequence;
    active=operation;
    const quiet=request.mode==='reload';
    let api:Bridge;
    let started=false,settled=false,stop:(()=>void)|undefined,timer=0,last=-1;
    const start=(name:string)=>{
      if(!quiet&&!started){
        started=true;
        loader().start(name);
      }
    };
    const finish=(session:number,accept:boolean)=>api.core.invoke('finish_save',{operation,session,accept});
    const discard=(reply:import('../../web/ipc').LoadReply)=>{
      if(reply?.operation===operation&&reply.status==='ready'){
        finish(reply.session,false).catch(console.error);
      }
    };
    try{
      api=tauri();
      if(!quiet)stop=await api.event.listen('ste-load',({payload:p})=>{
        if(active!==operation||settled||p?.operation!==operation)return;
        if(p.type==='start'&&typeof p.name==='string')start(p.name);
        if(p.type==='stage'&&started&&stage(p.stage)&&p.stage>last){
          last=p.stage;
          loader().stage(last);
        }
      });
      const task=api.core.invoke('load_save',{operation,request});
      const deadline=new Promise<never>((_,reject)=>{
        if(quiet)timer=setTimeout(()=>{
          task.then(discard,()=>{});
          reject(failure('timeout'));
        },30000);
      });
      const reply=await Promise.race([task,deadline]);
      settled=true;
      clearTimeout(timer);
      if(reply?.operation!==operation||typeof reply.name!=='string'||typeof reply.settingsSaved!=='boolean')throw failure();
      if(reply.status==='busy')throw failure('busy');
      if(reply.status==='cancelled'&&!quiet)return null;
      if(!reply.settingsSaved)settingsSaved(false);
      start(reply.name);
      if(reply.status==='error'&&kinds.has(reply.kind)&&stage(reply.stage))throw failure(reply.kind,reply.stage);
      if(reply.status!=='ready')throw failure();
      let data;
      try{data=decode(reply)}catch(error){discard(reply);throw error}
      if(await finish(reply.session,true)!==true)throw failure('stale');
      return data;
    }finally{
      clearTimeout(timer);
      active=null;
      if(stop)Promise.resolve().then(stop).catch(console.error);
    }
  }

  async function chooseSave(){
    if(active!==null||!loader().begin())return;
    try{
      const data=await load({mode:'choose'});
      if(data)loader().done(data);
      else loader().cancel();
    }catch(error){
      const issue=error instanceof Object && 'kind' in error && typeof error.kind==='string'?error.kind:'unknown';
      const index=error instanceof Object && 'stage' in error && typeof error.stage==='number'?error.stage:0;
      if(issue==='busy')loader().cancel();
      else loader().fail(issue,index);
    }
  }
  return {chooseSave,reloadSave:(off:string[],session:number)=>load({mode:'reload',off,session})};
}
