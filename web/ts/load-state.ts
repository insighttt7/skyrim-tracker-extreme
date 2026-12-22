type LoadPhase = 'Idle' | 'Loading' | 'Ready' | 'Reloading' | 'Error'
type RestPhase = Exclude<LoadPhase,'Loading'|'Reloading'>
type SaveOperation = {
  kind:'Loading'|'Reloading'
  origin:RestPhase
  name:string|null
  pending:SaveData|null
  fast:boolean
}

const LoadState=(()=>{
  let rest:RestPhase='Idle'
  let operation:SaveOperation|null=null
  let current:{name:string,data:SaveData}|null=null

  function canReload(){
    return !operation&&rest==='Ready'&&!!current?.data.engine
  }
  function begin(kind:SaveOperation['kind']){
    if(operation||(kind==='Reloading'&&!canReload()))return false
    const name=kind==='Loading'?null:current?.name??null
    operation={kind,origin:rest,name,pending:null,fast:false}
    return true
  }
  function start(name:string,fast:boolean){
    if(operation?.kind!=='Loading'||operation.name!==null)return false
    operation.name=name
    operation.fast=fast
    return true
  }
  function receive(data:SaveData){
    if(operation?.kind!=='Loading'||operation.name===null||operation.pending)return false
    operation.pending=data
    return true
  }
  function rendered(data:SaveData|null){
    current=data?{name:operation?.name||data.save.file,data}:null
    if(!operation)rest=current?'Ready':'Idle'
  }
  function settle(outcome:'success'|'cancel'|'failure'){
    if(!operation)return
    if(outcome==='cancel')rest=operation.origin
    else if(outcome==='failure')rest='Error'
    else rest=current?'Ready':'Idle'
    operation=null
  }
  function back(){
    if(operation||rest!=='Error'||!current)return false
    rest='Ready'
    return true
  }
  return {
    begin,start,receive,rendered,settle,back,
    get phase():LoadPhase{return operation?.kind??rest},
    get operation():Readonly<SaveOperation>|null{return operation},
    get current(){return current},
    get busy(){return operation!==null},
    get canReload(){return canReload()},
    // the comparison and settings panels stay available during playback
    get canOpenPanel(){return !operation||operation.name!==null},
  }
})()
