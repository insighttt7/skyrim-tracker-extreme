/* build tab rows before other scripts index them */
function addonTagText(a:Addon|undefined){
  const tag=String(a?.tag||'');
  return tag.replace(/\u200B/g,'').trim()?tag:'';
}
function translatedRowName(names:Dict<LanguageRow>,key:string,english:string,fallbackKey?:string){
  const direct=names?.[key];
  if(window.__STE_SEARCH__)return typeof direct==='object'?direct.name:english;
  return String(direct||(fallbackKey&&names?.[fallbackKey])||english);
}
(function(){
  var T = window.__STE_TABLES__ || {};

  // csv reader (';' separated, "" inside quotes)
  function readCsv(text:string){
    text = (text || '').replace(/^﻿/, '');
    var recs = [], rec = [], f = '', i = 0, n = text.length, q = false, start = true;
    while (i < n) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i += 2; continue; } q = false; i++; continue; }
        f += c; i++; continue;
      }
      if (c === '"' && start) { q = true; start = false; i++; continue; }
      if (c === ';') { rec.push(f); f = ''; start = true; i++; continue; }
      if (c === '\r' || c === '\n') {
        rec.push(f); f = ''; start = true;
        if (!(rec.length === 1 && rec[0] === '')) recs.push(rec);
        rec = [];
        i += (c === '\r' && text[i + 1] === '\n') ? 2 : 1;
        continue;
      }
      f += c; start = false; i++;
    }
    if (f !== '' || rec.length) { rec.push(f); recs.push(rec); }
    var head = recs.shift() || [];
    return recs.map(function(r){
      var o:TableRow = {};
      head.forEach(function(h, k){ o[h] = r[k] === undefined ? '' : r[k]; });
      return o;
    });
  }
  function rows(name:string){ return readCsv(T[name]); }
  window.__STE_RULE_ROWS__ = rows('rules.csv');
  const trackerRows:Dict<TableRow[] >=window.__STE_TRACKER_ROWS__={};
  function records(name:string){
    return trackerRows[name]=rows(name+'_tracker.csv');
  }

  function esc(s:unknown){
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
  }

  var CHIP:Dict<string>= {
    'AE': '<span class="chip ae"><span>AE</span></span>',
    'Dragonborn': '<span class="chip dragonborn"><span>Dragonborn</span></span>',
    'Dawnguard': '<span class="chip dawnguard"><span>Dawnguard</span></span>',
    'Hearthfire': '<span class="chip hearthfire"><span>Hearthfire</span></span>',
    'Necromantic Grimoire': '<span class="chip necromantic"><span>Necromantic Grimoire</span></span>',
    'Rare Curios': '<span class="chip rarecurios"><span>Rare Curios</span></span>'
  };
  var OPT = '<span class="chip opt" data-role="status" data-status="opt"><svg class="ic" viewBox="0 0 16 16" fill="none">'
    + '<path d="M8 1.5l2 4.2 4.5.6-3.3 3.2.8 4.5L8 12l-4 2 .8-4.5L1.5 6.3l4.5-.6L8 1.5z" stroke="currentColor" '
    + 'stroke-width="1.4" stroke-linejoin="round"/></svg><span>Optional</span></span>';
  var NOT_DISCOVERED = '<span class="chip notdiscovered" data-role="status" data-status="notdiscovered">'
    + '<svg class="ic" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.5" stroke="currentColor" '
    + 'stroke-width="1.6" stroke-dasharray="2 2"/></svg><span>Not discovered</span></span>';
  // plugins every game has: their rows are never hidden
  // (_resourcepack.esl is not one: it came with 1.6.1130 - its rows show only when the save has it)
  var BASE:Dict<number>= {'skyrim.esm':1, 'update.esm':1, 'dawnguard.esm':1, 'hearthfires.esm':1, 'dragonborn.esm':1};
  function tags(r:TableRow){ return (r.Tags || '').split('~').filter(Boolean); }
  // add-on tags and quest tags read from the tables
  var ADDONS:Dict<Addon>= {};
  (window.__STE_ADDONS__ || []).forEach(function(a){ ADDONS[a.id] = a; });
  var AQ:Window["__QUEST_TAGS__"] = window.__QUEST_TAGS__ = {optional: [], alternative: []};
  function addonChip(r:TableRow){
    var a = ADDONS[r._Addon];
    var tag = addonTagText(a);
    return tag ? '<span class="chip addon" data-role="source"><span>' + esc(tag) + '</span></span>' : '';
  }
  function addonAttr(r:TableRow,a:string[][]){
    if (r._Addon) a.push(['data-addon', r._Addon]);
    if (r._TranslationKey) a.push(['data-translation-key', r._TranslationKey]);
    var t = tags(r);
    if (t.indexOf('Alternative') >= 0 && !a.some(function(x){ return x[0] === 'data-alternative'; })) a.push(['data-alternative', '1']);
    if (t.indexOf('Optional') >= 0 && !a.some(function(x){ return x[0] === 'data-optional'; })) a.push(['data-optional', '1']);
    return a;
  }
  // optional first, then the status tag (if any), then the content tags
  function chips(t:string[],status?:string){
    var out = (t.indexOf('Optional') >= 0 ? OPT : '') + (status || '');
    t.forEach(function(x){ if (CHIP[x]) out += CHIP[x]; });
    return out;
  }
  function pluginAttr(p:string){
    p = (p || '').trim().toLowerCase();
    return p && !BASE[p] ? [['data-plugin', p]] : [];
  }
  function row(key:string,name:string,chipHtml:string,attrs:string[][],qid?:string[]){
    var a = attrs.map(function(x){ return ' ' + x[0] + '="' + esc(x[1]) + '"'; }).join('');
    return '<div class="q" data-key="' + esc(key) + '"' + a + '><span class="q-n">' + esc(name)
      + '</span><span class="s">' + chipHtml + '</span>'
      // each editor id on its own: a click copies the one clicked
      + (qid != null ? '<span class="q-id">' + qid.map(function(x){ return '<span class="qp">' + esc(x) + '</span>'; }).join(', ') + '</span>' : '')
      + '</div>';
  }
  function cat(name:string,inner:string){
    return '<div class="cat open"><div class="cat-h"><div class="cat-t"><span class="ar">▶</span> ' + esc(name)
      + '</div><div class="cat-m"><span class="done">0</span><span class="sep">/</span><span class="total">0</span></div></div>'
      + '<div class="cat-b"><div><div class="inner">' + inner + '</div></div></div></div>';
  }
  // rows -> blocks with nested sub-blocks
  function blocks(items:string[][]){
    var out:{b:string;parts:{sb:string|null;rows:string[]}[]}[] = [];
    items.forEach(function(it){
      var last = out[out.length - 1];
      if (!last || last.b !== it[0]) out.push(last = {b: it[0], parts: []});
      var p = last.parts[last.parts.length - 1], sb = it[1] || null;
      if (!p || p.sb !== sb) last.parts.push(p = {sb: sb, rows: []});
      p.rows.push(it[2]);
    });
    return out.map(function(b){
      return cat(b.b, b.parts.map(function(p){
        return p.sb === null ? p.rows.join('') : cat(p.sb, p.rows.join(''));
      }).join(''));
    }).join('');
  }
  function panel(name:string){ return required(document.querySelector<HTMLElement>('.panel[data-panel="' + name + '"]'),name); }
  // the panel's one section: its heading is in the html, the blocks follow it
  function fill(name:string,items:string[][]){
    required(panel(name).querySelector<HTMLElement>('.sec')).insertAdjacentHTML('beforeend', blocks(items));
  }

  // spells, enchanting, shouts, ingredients
  function byEditorId(name:string){
    fill(name, records(name).map(function(r){
      var t = tags(r), a:string[][] = [];
      var providers = [r.Plugin].concat((r.AlternateCandidates || '').split('~').filter(Boolean).map(function(c){return c.split(':')[0].trim()}));
      a = a.concat(pluginAttr(r.ContentPlugin || providers.join('|')));
      if (t.indexOf('Optional') >= 0) a.push(['data-optional', '1']);
      return [r.Block, r.SubBlock, row(r._Key || r.EditorID, r.Name, chips(t) + addonChip(r), addonAttr(r, a))];
    }));
  }
  byEditorId('spells');
  byEditorId('enchanting');
  byEditorId('shouts');
  byEditorId('ingredients');

  // perks
  fill('perks', records('perks').map(function(r){
    var t = tags(r), a = [['data-perk', r.Plugin + ':' + r.LocalID]].concat(pluginAttr(r.Plugin));
    if (t.indexOf('Optional') >= 0) a.push(['data-optional', '1']);
    return [r.Block, r.SubBlock, row(r._Key || r.EditorID, r.Name, chips(t) + addonChip(r), addonAttr(r, a))];
  }));

  // books, collectibles
  function items(name:string){
    fill(name, records(name).map(function(r){
      var first = r.BaseIDs.split('~')[0];
      var a = [['data-item', r._Key || r.Key]].concat(pluginAttr(first.split(':')[0]));
      if ((r.MatchMode || '').toUpperCase() === 'COUNT') a.push(['data-required', r.RequiredCount]);
      return [r.Block, r.SubBlock, row(r._Key || r.Key, r.Name, chips(tags(r)) + addonChip(r), addonAttr(r, a))];
    }));
  }
  items('books');
  items('collectibles');

  // locations
  fill('locations', records('locations').map(function(r){
    var a = pluginAttr(r.MarkerIDs.split(':')[0]);
    return [r.Block, r.SubBlock, row(r._Key || r.Key.trim(), r.Name, chips(tags(r), NOT_DISCOVERED) + addonChip(r), addonAttr(r, a))];
  }));

  // quests: tab -> panel, section -> section
  var PANEL:Dict<string>= {'Skyrim':'skyrim', 'Dawnguard':'dawnguard', 'Dragonborn':'dragonborn',
               'Townsfolk Requests':'subquests', 'Hidden Bosses':'bosses', 'Treasures':'treasures'};
  var SECTION_TITLE:Dict<string>= {'AE': 'ANNIVERSARY EDITION'};
  var SECTION_ATTR:Dict<string>= {'AE': ' data-section="ae"', 'Creation Club': ' data-section="cc"'};
  var perPanel:Dict<{name:string;items:string[][]}[]> = {};
  records('quests').forEach(function(r){
    var secs = perPanel[PANEL[r.Tab.trim()]] = perPanel[PANEL[r.Tab.trim()]] || [];
    var s = secs[secs.length - 1];
    if (!s || s.name !== r.Section) secs.push(s = {name: r.Section, items: []});
    var plugin = r.ContentPlugin || (r.Candidates ? r.Candidates.split(':')[0] : '');
    var a = pluginAttr(plugin);
    if (r.ExcludeFromTotal.trim() === '1') a.push(['data-nocount', 'true']);
    var questTags = tags(r);
    var source = questTags.find(t => t === 'Dawnguard' || t === 'Dragonborn');
    if (source) a.push(['data-source', source.toLowerCase()]);
    var key = r._Key || r.Key;
    if ((r.TrackingMode || '').trim().toLowerCase() === 'manual') a.push(['data-manual', '1']);
    if (r._Addon) a.push(['data-addon', r._Addon]);
    if (r._TranslationKey) a.push(['data-translation-key', r._TranslationKey]);
    questTags.forEach(function(t){
      if (t === 'Optional') AQ.optional.push(key);
      if (t === 'Alternative') AQ.alternative.push(key);
    });
    s.items.push([r.Block, r.SubBlock, row(key, r.Name, '', a, r.EditorIDs.split('~'))]);
  });
  Object.keys(perPanel).forEach(function(name){
    panel(name).insertAdjacentHTML('beforeend', perPanel[name].map(function(s){
      return '<div class="sec"' + (SECTION_ATTR[s.name] || '') + '><div class="sec-t">'
        + esc(SECTION_TITLE[s.name] || s.name.toUpperCase()) + '</div>' + blocks(s.items) + '</div>';
    }).join(''));
  });

  // load every font at start, not only when a text first needs it
  if (document.fonts) document.fonts.forEach(function(f){ if (f.status === 'unloaded') f.load().catch(function(){}); });
})();
