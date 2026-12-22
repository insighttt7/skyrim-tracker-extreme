const TrackerSearch=(function(){
  const entries=new WeakMap<HTMLElement,Badge>();
  const local=new Map<number,Set<HTMLElement>>(),byPlugin=new Map<string,Set<HTMLElement>>();
  const prepared=window.__STE_SEARCH__;
  let order:Plugins|null=null,full:Map<number,Set<HTMLElement>>|null=null,offlineReady=false;

  function add<T>(map:Map<T,Set<HTMLElement>>,key:T,q:HTMLElement){
    if(!map.has(key))map.set(key,new Set());
    required(map.get(key),'form index').add(q);
  }
  function index(cat:string,r:TableRow){
    const q=ROW_BY_KEY[cat].get(r._Key||r.Key?.trim()||r.EditorID);
    if(!q)return;
    const ids=[r.EditorIDs,r.EditorID,r.BaseEditorIDs];
    const forms=[r.Candidates,r.MarkerIDs,r.BaseIDs,r.PersistentRefIDs,r.AlternateCandidates];
    if(r.Plugin&&r.LocalID)forms.push(r.Plugin+':'+r.LocalID);
    for(const field of forms){
      if(!field)continue;
      for(const candidate of field.split('~')){
        const [form,editor]=candidate.split('=');
        if(editor)ids.push(editor);
        const [plugin,hex]=form.trim().toLowerCase().split(':');
        if(!plugin||!hex||!/^(?:0x)?[0-9a-f]{1,8}$/.test(hex.trim()))continue;
        // marker tables can carry an old load index in the high byte
        const id=parseInt(hex,16)&0xffffff;
        add(local,id,q);
        add(byPlugin,plugin.trim()+':'+id,q);
      }
    }
    if(prepared)return;
    const name=required(q.querySelector<HTMLElement>('.q-n')).textContent.toLowerCase();
    const editors=ids.filter(Boolean).join('~').replaceAll('~',', ').toLowerCase();
    entries.set(q,{name,english:name,editors});
  }
  function offlineIndex(){
    if(offlineReady)return;
    for(const [cat,rows] of Object.entries(window.__STE_TRACKER_ROWS__)){
      rows.forEach(r=>index(cat,r));
    }
    offlineReady=true;
  }
  if(prepared){
    for(const [cat,rows] of Object.entries(prepared)){
      for(const [key,row] of Object.entries(rows)){
        const q=required(ROW_BY_KEY[cat].get(key),key);
        for(const id of row.local)add(local,id,q);
        entries.set(q,{name:row.english,english:row.english,editors:row.editors});
      }
    }
  }else offlineIndex();

  function lookup(v:string){
    if(!/^(?:0x)?(?:[a-f0-9]{1,6}|[a-f0-9]{8})$/.test(v))return;
    const hex=v.replace(/^0x/,'');
    const id=parseInt(hex,16);
    if(hex.length<8)return local.get(id);
    if(full)return full.get(id);
    const slot=id>>>24;
    if(slot===0xff)return;
    const light=slot===0xfe;
    const plugin=light?order?.light?.[(id>>>12)&0xfff]:order?.full?.[slot];
    if(plugin)return byPlugin.get(plugin.trim().toLowerCase()+':'+(id&(light?0xfff:0xffffff)));
  }
  return {
    setPlugins(plugins:Plugins|null,forms?:Engine["forms"]){
      order=plugins;
      full=forms?new Map():null;
      if(full&&forms){
        for(const [id,cat,key] of forms)add(full,id,required(ROW_BY_KEY[cat].get(key),key));
      }else if(plugins)offlineIndex();
    },
    setName(q:HTMLElement,text:string,translated?:LanguageRow){
      const entry=required(entries.get(q),'search row');
      entry.name=prepared?typeof translated==='object'?translated.search:entry.english:text.toLowerCase();
    },
    nameKey(q:HTMLElement){return required(entries.get(q),'search row').name},
    query(v:string):(q:HTMLElement)=>boolean{
      if(!v)return ()=>true;
      const forms=lookup(v);
      return q=>{
        const entry=required(entries.get(q),'search row');
        return forms?.has(q)||entry.name.includes(v)||entry.english.includes(v)||entry.editors.includes(v);
      };
    }
  };
})();
