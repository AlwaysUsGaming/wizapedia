// Frozen eight-item pilot regression fixture only; not generalized intake or production import. Pure functions; no workbook writes or network. Explicit allowlist; do not enable bulk without Management approval.
function makeRows(grid){const headers=grid[0].values.map(c=>c.formattedValue||"");if(new Set(headers.filter(Boolean)).size!==headers.filter(Boolean).length)throw Error("Duplicate headers: review rather than overwrite");return grid.slice(1).map(row=>Object.fromEntries(headers.flatMap((h,i)=>h?[[h,row.values[i]||{}]]:[])))}
function normalizeResponse(raw){const norm=h=>h.toLowerCase().replace(/peirce/g,"pierce").replace(/[^a-z0-9]/g,"");const get=c=>c?.formattedValue??c?.effectiveValue?.stringValue??c?.effectiveValue?.numberValue??c?.userEnteredValue?.stringValue??null;const normalizedHeaders=Object.keys(raw).map(norm);if(new Set(normalizedHeaders).size!==normalizedHeaders.length)throw Error("Ambiguous normalized headers; preserve original response for review");const by=Object.fromEntries(Object.entries(raw).map(([h,c])=>[norm(h),c]));const val=k=>get(by[k]);const number=(c,percent=false)=>{if(c==null)return null;const x=get(c);if(x===null||String(x).trim()==="")return null;const n=c.effectiveValue?.numberValue; if(typeof n==="number")return percent&&c.effectiveFormat?.numberFormat?.type==="PERCENT"?Math.round(n*100*1e9)/1e9:n;const m=String(x).replace(/,/g,"").match(/^\s*\+?(-?\d+(?:\.\d+)?)\s*%?\s*$/);return m?Number(m[1]):null};const schoolValues=x=>[...String(x??"").matchAll(/\b(Balance|Death|Fire|Ice|Life|Myth|Storm|Universal|Shadow|Sun|Moon|Star)\b\s*[:=]?\s*\+?(-?\d+(?:\.\d+)?)\s*%?/gi)].map(m=>({school:m[1][0].toUpperCase()+m[1].slice(1).toLowerCase(),value:Number(m[2])}));const specs={maxhealth:["Max Health",null],powerpip:["Power Pip Chance","percent"],universalaccuracy:["Universal Accuracy","percent"],universalcrit:["Universal Critical Rating","rating"],universalcritblock:["Universal Critical Block Rating","rating"],universaldamage:["Universal Damage","percent"],universalresist:["Universal Resistance","percent"],universalpierce:["Universal Pierce","percent"],universalpipconversion:["Universal Pip Conversion","rating"],mana:["Max Mana",null],incominghealth:["Incoming Healing","percent"],outgoinghealth:["Outgoing Healing","percent"],archmastery:["Archmastery Rating","rating"]};const scoped={schoolaccuracy:["Accuracy","percent"],schoolcrit:["Critical Rating","rating"],schoolcritblock:["Critical Block Rating","rating"],schooldamage:["Damage","percent"],schoolresist:["Resistance","percent"],schoolpierce:["Pierce","percent"],schoolpipconversion:["Pip Conversion","rating"]};let stats=[],unparsed=[];for(const [k,[label,unit]] of Object.entries(specs)){if(val(k)==null||String(val(k)).trim()==="")continue;let n=number(by[k],unit==="percent");if(n===null)unparsed.push(k);else stats.push({label,value:n,unit,raw:String(val(k))})}for(const [k,[label,unit]] of Object.entries(scoped)){if(val(k)==null||String(val(k)).trim()==="")continue;let v=schoolValues(val(k));if(!v.length)unparsed.push(k);for(const q of v)stats.push({label:q.school+" "+label,value:q.value,unit,raw:String(val(k))})}const split=k=>String(val(k)??"").split(/[,;\n]/).map(x=>x.trim()).filter(Boolean);const price=k=>{const x=val(k);if(x==null||String(x).trim()==="")return null;const m=String(x).match(/([\d,]+(?:\.\d+)?)\s*(Crowns?|Gold|Arena Tickets?|Lunari|Kelp)/i);return m?{amount:Number(m[1].replace(/,/g,"")),currency:/crown/i.test(m[2])?"Crowns":m[2].replace(/^./,q=>q.toUpperCase()),raw:String(x)}:{raw:String(x),amount:null,currency:null}};const known=new Set([...Object.keys(specs),...Object.keys(scoped),"timestamp","itemname","level","slot","school","itemcard","jewelsockets","pinsockets","tradeable","auctionable","droppedby","vendor","purchaseprice","recipe","notes","tier","vendorsellprice","source","atthestartofbattle","size","maximumcopies","maximumschoolcopies","sideboard"]);const qty=k=>{let x=val(k);return x==null||String(x).trim()===""?null:Number(String(x).match(/\d+/)?.[0]??NaN)};const start=val("atthestartofbattle");let sm=start==null?null:String(start).match(/(\d+)\s*(Power|Regular|Normal)?\s*Pips?/i);if(sm)stats.push({label:/power/i.test(sm[2]||"")?"Starting Power Pip":"Starting Pip",value:Number(sm[1]),unit:null,raw:String(start)});else if(start)unparsed.push("atthestartofbattle");return {name:String(val("itemname")??"").trim(),level:qty("level"),slot:val("slot"),school:val("school"),timestamp:val("timestamp"),stats,cards:split("itemcard"),sockets:[...split("jewelsockets").map(shape=>({shape,kind:"jewel"})),...split("pinsockets").map(shape=>({shape,kind:"pin"}))],deck:{maxSpells:qty("size"),maxCopies:qty("maximumcopies"),schoolCopyLimits:schoolValues(val("maximumschoolcopies")),maxTreasureCards:qty("sideboard")},tradeable:val("tradeable"),auctionable:val("auctionable"),drop:val("droppedby"),vendor:val("vendor"),purchase:price("purchaseprice"),sell:price("vendorsellprice"),recipe:val("recipe"),tier:val("tier"),notes:val("notes"),source:val("source"),unknown:Object.fromEntries(Object.entries(raw).filter(([h])=>!known.has(norm(h)))),unparsed,raw}}
const published = {
  "Baleful Hardback Helmet": {
    "id": 1654163,
    "slot": "Hat",
    "sell": 29635,
    "drop": "Bodleian Harrow",
    "stats": [
      [
        "Max Health",
        997
      ],
      [
        "Power Pip Chance",
        7,
        "%"
      ],
      [
        "Death Accuracy",
        6,
        "%"
      ],
      [
        "Death Critical Rating",
        155
      ],
      [
        "Universal Critical Block Rating",
        116
      ],
      [
        "Death Damage",
        34,
        "%"
      ],
      [
        "Universal Resistance",
        15,
        "%"
      ],
      [
        "Death Pierce",
        6,
        "%"
      ]
    ]
  },
  "Baleful Plot Armor": {
    "id": 1654170,
    "slot": "Robe",
    "sell": 29635,
    "drop": "Bodleian Harrow",
    "stats": [
      [
        "Max Health",
        1443
      ],
      [
        "Power Pip Chance",
        10,
        "%"
      ],
      [
        "Death Accuracy",
        6,
        "%"
      ],
      [
        "Death Critical Rating",
        103
      ],
      [
        "Universal Critical Block Rating",
        146
      ],
      [
        "Death Damage",
        30,
        "%"
      ],
      [
        "Universal Resistance",
        20,
        "%"
      ],
      [
        "Death Pierce",
        7,
        "%"
      ]
    ]
  },
  "Baleful Page Treaders": {
    "id": 1654177,
    "slot": "Boots",
    "sell": 29635,
    "drop": "Bodleian Harrow",
    "stats": [
      [
        "Max Health",
        1280
      ],
      [
        "Power Pip Chance",
        6,
        "%"
      ],
      [
        "Death Accuracy",
        4,
        "%"
      ],
      [
        "Death Critical Rating",
        117
      ],
      [
        "Universal Critical Block Rating",
        182
      ],
      [
        "Death Damage",
        39,
        "%"
      ],
      [
        "Universal Resistance",
        12,
        "%"
      ],
      [
        "Death Pierce",
        5,
        "%"
      ]
    ]
  },
  "Baleful Archival Quill": {
    "id": 1653287,
    "slot": "Wand",
    "sell": 26150,
    "drop": "Bodleian Harrow",
    "stats": [
      [
        "Death Accuracy",
        4,
        "%"
      ],
      [
        "Universal Critical Rating",
        51
      ],
      [
        "Death Critical Rating",
        68
      ],
      [
        "Universal Critical Block Rating",
        105
      ],
      [
        "Universal Damage",
        14,
        "%"
      ],
      [
        "Death Damage",
        12,
        "%"
      ],
      [
        "Death Pierce",
        7,
        "%"
      ],
      [
        "Death Pip Conversion",
        182
      ],
      [
        "Starting Power Pip",
        1
      ]
    ]
  },
  "Baleful Archival Dirk": {
    "id": 1653785,
    "slot": "Athame",
    "sell": 17435,
    "drop": "Imogen Nightgrove",
    "stats": [
      [
        "Max Health",
        978
      ],
      [
        "Max Mana",
        232
      ],
      [
        "Universal Critical Block Rating",
        134
      ],
      [
        "Universal Damage",
        13,
        "%"
      ],
      [
        "Death Damage",
        10,
        "%"
      ],
      [
        "Outgoing Healing",
        8,
        "%"
      ]
    ]
  },
  "Baleful Archival Band": {
    "id": 1653799,
    "slot": "Ring",
    "sell": 17435,
    "drop": "Imogen Nightgrove",
    "stats": [
      [
        "Max Health",
        606
      ],
      [
        "Max Mana",
        192
      ],
      [
        "Universal Critical Rating",
        64
      ],
      [
        "Death Critical Rating",
        51
      ],
      [
        "Death Damage",
        14,
        "%"
      ],
      [
        "Outgoing Healing",
        10,
        "%"
      ]
    ]
  },
  "Baleful Archival Array": {
    "id": 1653421,
    "slot": "Deck",
    "sell": 10460,
    "drop": "Imogen Nightgrove",
    "stats": [
      [
        "Max Health",
        200
      ],
      [
        "Death Critical Rating",
        70
      ],
      [
        "Universal Critical Block Rating",
        84
      ],
      [
        "Archmastery Rating",
        55
      ],
      [
        "Starting Pip",
        1
      ]
    ],
    "deck": {
      "maxSpells": 64,
      "maxCopies": 4,
      "maxSchoolCopies": 6,
      "maxTreasureCards": 36,
      "schoolCopyLimits": [
        {
          "school": "Death",
          "value": 6
        }
      ]
    }
  },
  "Baleful Archival Ampul": {
    "id": 1653792,
    "slot": "Amulet",
    "sell": 13945,
    "drop": "Imogen Nightgrove",
    "stats": [
      [
        "Max Health",
        566
      ],
      [
        "Universal Critical Block Rating",
        77
      ],
      [
        "Universal Resistance",
        10,
        "%"
      ],
      [
        "Universal Pip Conversion",
        98
      ],
      [
        "Death Pip Conversion",
        98
      ]
    ]
  }
};
function applyPilot(catalog,rows,pub){const clone=JSON.parse(JSON.stringify(catalog)),evidence=[];for(const raw of rows){const n=normalizeResponse(raw),p=pub[n.name];if(!p||n.level!==170||n.school!=="Death"||n.slot!==p.slot||n.unparsed.length)throw Error("Outside verified pilot scope or unparsed field: "+n.name);const matches=clone.records.filter(x=>x.name===n.name&&x.school===n.school&&x.slot===p.slot&&(x.level===null||x.level===170)&&x.tier==null&&x.variant==null);if(matches.length!==1)throw Error("Identity not unique: "+n.name);const x=matches[0],url="https://wizard404.com/gear/"+p.id,key="equipment-form-pilot:"+n.timestamp+":"+n.name;const prior=x.formIntake;if(prior){if(prior.key!==key||JSON.stringify(nonBlankCells(prior.raw))!==JSON.stringify(nonBlankCells(raw)))throw Error("Revised response requires explicit reconciliation, never duplicate: "+n.name);continue}const submitted=n.stats.filter(v=>!(n.name.endsWith("Quill")&&v.label==="Universal Pip Conversion"));const mismatches=[];for(const v of submitted){if(!p.stats.some(q=>q[0]===v.label&&q[1]===v.value&&(q[2]==="%"?v.unit==="percent":true)))mismatches.push(v.label)}if(mismatches.length)throw Error("Unreviewed numerical difference "+n.name+": "+mismatches.join(","));let notes=[];if(n.name.endsWith("Quill"))notes.push("Submitted Universal Pip Conversion 1 not promoted; published Death Pip Conversion 182 and separately one starting Power Pip; historical 51 Universal Damage corrected in published profile to Universal Critical Rating. Submitted resale 1308 Gold versus published 26150 Gold remains unresolved. Wizard404 weapon subtype Sword; canonical slot Wand retained.");if(n.name.endsWith("Band"))notes.push("Supervisor reported initial Amulet submission; refreshed response and independent published evidence say Ring. Original earlier value is supervisor-attributed, not a retrieved original cell.");if(n.name.endsWith("Ampul"))notes.push("Management clarification and published profile confirm separate Universal and Death Pip Conversion 98 each; no deduplication.");if(/no drop sources known/i.test(n.drop||""))notes.push("Submitted no known drop sources; published named "+p.drop+" route retained; drop tier not independently established.");if(n.cards.length)notes.push("Card names Management-supplied; item-specific published page does not identify these names in readable text; no quantities inferred.");const socketCount=(ss)=>ss.map(s=>s.shape.toLowerCase()).sort().join("|");if(socketCount(x.sockets)!==socketCount(n.sockets))throw Error("Unreviewed socket multiset discrepancy "+n.name);x.historicalIdentity={id:x.id,level:x.level,reason:"Original stable ID and historical level-unspecified evidence preserved; exact item-specific level-170+ identity corroborated."};x.level=170;x.levelEvidence="Published item page: Death-only, level 170+; Management response agrees (170 and 170+ equivalent minimum-level forms). Original ID retained.";x.stats.push({source:"Management-supplied equipment form; original response retained in pilot evidence",status:"Management submission, normalized and separately qualified; not firsthand game verification",values:submitted});x.socketSnapshots=[...(x.socketSnapshots||[]),{source:"Original historical record",shapes:x.sockets.map(y=>y.shape),sockets:x.sockets},{source:"Management submission; order irrelevant",shapes:n.sockets.map(y=>y.shape)}];x.sockets=n.sockets.map(y=>({...y,position:null,state:y.kind==="jewel"?"locked":null,source:url}));x.cards=n.cards.map(name=>({name,status:"Management-supplied name; copies not required; published identity not independently verified"}));x.auctionable=false;x.tradeable=String(n.tradeable).toLowerCase()==="yes";x.acquisition.push({method:"Card pack",location:n.vendor,detail:`${n.purchase.amount} ${n.purchase.currency} per pack; not individual purchase price`,status:"Management submission; pack availability not independently verified"},{method:"Crafting recipe listed",location:null,detail:n.recipe,status:"Management recipe name; published recipe association corroborated, ingredients/vendor not verified",source:url},{method:"Published drop",location:p.drop,detail:"Named item-specific route; no live drop or tier verification",source:url,status:"published"});if(n.drop&&!/no drop sources known/i.test(n.drop))x.acquisition.push({method:"Submitted drop",location:n.drop,detail:"Tier is encounter tier, not item tier",status:"Management submission"});x.sources.push({page:n.source,raw:"Submitted item-specific link; attempted retrieval unsuccessful.",status:"Management source link, inaccessible during pilot"},{page:url,raw:"Independent published item-level profile, socket multiset, recipe association, named drop, no auction and vendor resale inspected; not firsthand.",status:"published evidence"},{page:"../assets/equipment-evidence/baleful-form-pilot-2026-12-05.json",raw:"Original typed and displayed cells, timestamps, normalized values and source discrepancies retained; blank = Not Applicable.",status:"Management evidence index"});x.prices={pack:n.purchase,vendorSell:[{amount:p.sell,currency:"Gold",source:url,status:"published"},...(n.sell?[{...n.sell,status:"Management submission"}]:[])]};x.formIntake={key,raw,unknown:n.unknown,unparsed:n.unparsed,notes};x.verification={...x.verification,asOf:"2026-12-05",status:"Complete visible published numerical profile; additional properties separately qualified",identity:"Death only; minimum level 170; "+p.slot,itemSource:url,sources:[url,n.source],baseStats:p.stats.map(q=>q[0]+": "+q[1]+(q[2]||"")),publishedStats:p.stats.map(q=>({label:q[0],value:q[1],unit:q[2]==="%"?"percent":/Rating|Conversion/.test(q[0])?"rating":null})),statCoverage:{shown:p.stats.length,complete:true},properties:"No auction (published); tradeable (Management). "+(x.sockets.some(y=>y.kind==="jewel")?"Published jewel sockets locked; Legendary Socket Wrench or 200 Crowns to unlock. ":"Published pins require no unlocking. ")+"Published resale "+p.sell+" Gold. "+(n.sell?"Submitted resale "+n.sell.raw+". ":"")+"No may cast or item set bonus listed by published source. "+notes.join(" "),...(p.deck?{deckConfiguration:p.deck}:{})};evidence.push({key,canonicalId:x.id,name:n.name,originalResponse:raw,normalized:{...n,raw:undefined},published:{...p,url},notes,disposition:"Reconciled historical identity in place; level minimum 170; no duplicate created"})}return {catalog:clone,evidence}}

// Added empty columns are Not Applicable to older responses, not identity changes.
function nonBlankCells(raw){return Object.fromEntries(Object.entries(raw).filter(([,c])=>{const v=c?.formattedValue??c?.effectiveValue?.stringValue??c?.effectiveValue?.numberValue??c?.userEnteredValue?.stringValue??null;return v!==null&&String(v).trim()!==""}).sort(([a],[b])=>a.localeCompare(b)))}
export {makeRows, normalizeResponse, applyPilot, published};
