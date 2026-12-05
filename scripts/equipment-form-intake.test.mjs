// Run with node scripts/equipment-form-intake.test.mjs; synthetic cases never write catalog.
import assert from "node:assert/strict";
import fs from "node:fs";
import {normalizeResponse,planIntake,identityKey,makeRows} from "./equipment-form-intake.mjs";
import {applyPilot,published} from "./equipment-form-pilot-fixture.mjs";
const catalog=JSON.parse(fs.readFileSync(new URL("../assets/equipment-canonical.json",import.meta.url),"utf8")),fixture=JSON.parse(fs.readFileSync(new URL("../assets/equipment-evidence/baleful-form-pilot-2026-12-05.json",import.meta.url),"utf8"));
export function runTests(api,catalog,fixture,legacy){
const {normalizeResponse:n,planIntake:p,identityKey:key,makeRows:rows}=api;let count=0;function check(v,msg){if(!v)throw Error(msg);count++}
const raw={"Timestamp":"synthetic-1","Item Name":"Synthetic Staff","Level":"45+","Slot":"Wand","School":"Fire","Tier":"2","Variant":"Deluxe","Power Pip":{formattedValue:"7.00%",effectiveValue:{numberValue:.07},effectiveFormat:{numberFormat:{type:"PERCENT"}}},"School Damage":"Fire +5%, Storm 7%","School Pip Conversion":"Universal 98, Death 98","Universal Resist":"","Mana":0,"Tradeable":"No","Auctionable":"Yes","Crowns Only":"No","Jewel Sockets":"Circle, Circle, Tear x2","Pin Sockets":"Sword, Shield","Item Cards":"A, B","Purchase Price":"(1,250 Arena Tickets)","Vendor Sell Price":"10 Gold","Acquisition Method":"Vendor","Vendor":"Synthetic vendor","Recipe":"","Dropped By":"","Starting Pips":"1 Power Pip, 2 Regular Pips","New mechanic":"original text"};let x=n(raw);
check(x.school==="Fire"&&x.level===45&&x.slot==="Wand"&&x.variant==="Deluxe"&&x.tier==="2","nonpilot identity");
check(x.stats.some(s=>s.label==="Power Pip Chance"&&s.value===7),"formatted percent");
check(x.stats.filter(s=>/Damage$/.test(s.label)).length===2,"multi-school damage");
check(x.stats.some(s=>s.label==="Universal Pip Conversion"&&s.value===98)&&x.stats.some(s=>s.label==="Death Pip Conversion"&&s.value===98),"separate pip conversions");
check(!x.stats.some(s=>s.label==="Universal Resistance")&&x.notApplicable.includes("Universal Resist"),"blank N/A");
check(x.stats.some(s=>s.label==="Max Mana"&&s.value===0),"explicit zero");
check(x.eligibility.tradeable===false&&x.eligibility.auctionable===true&&x.eligibility.crownsOnly===false,"independent flags");
check(x.sockets.filter(s=>s.kind==="jewel").length===4&&x.sockets.filter(s=>s.kind==="pin").length===2&&x.sockets.every(s=>s.position===null&&s.unlockRequired===null),"socket multiplicity and unknown position/lock");
check(x.cards.length===2&&x.cards.every(c=>!("copies" in c)),"optional card quantities");
check(x.prices.purchase.amount===1250&&x.prices.purchase.currency==="Arena Tickets"&&x.prices.purchase.kind==="individual"&&x.prices.vendorSell.amount===10,"separate prices");
check(!("recipe" in x.acquisition)&&!("droppedby" in x.acquisition),"no invented acquisition");
check(x.stats.some(s=>s.label==="Starting Power Pip"&&s.value===1)&&x.stats.some(s=>s.label==="Starting Pip"&&s.value===2),"multiple start pips");
check(x.unknown["New mechanic"]==="original text","unknown header retained");
let y=n({"Item Name":"Synthetic universal","School":"Any","Slot":"Ring","Level":10,"Purchase Price":"30 Blue Tokens","Vendor":"Synthetic Pack","Quest":"Example","Badge":"Example badge"});check(y.school==="Universal"&&y.prices.purchase.currency==="Blue Tokens"&&y.prices.purchase.kind==="pack"&&y.acquisition.quest==="Example"&&y.acquisition.badge==="Example badge","universal, new currency, pack and quest/badge");
check(y.eligibility.auctionable===null&&y.eligibility.tradeable===null&&y.eligibility.crownsOnly===null,"no eligibility defaults");
let z=n({"Item Name":"Deck example","School":"Ice","Slot":"Deck","Level":160,"Size:":"64 Spells","Maximum Copies:":"4 Spells","Maximum School Copies:":"Ice 6 Spells, Myth 5 Spells","Sideboard:":"36 Treasure Cards","Archmastery":55});check(z.deck.maxSpells===64&&z.deck.maxCopies===4&&z.deck.schoolCopyLimits.length===2&&z.deck.maxTreasureCards===36,"deck capacities");
check(n({"School Damage":"Fire 5 and unresolved value"}).unparsed.length===1,"partial parse quarantined");
check(n({"Level":"not a level","Auctionable":"perhaps","Purchase Price":"unknown"}).unparsed.length===3,"invalid fields retained");
check(n({"Universal Peirce":"+6%","Incoming Healing":"8%","Power Pip":"12%"}).stats.length===3,"spelling and text percentages");
check(n({"Power Pip":{formattedValue:"",effectiveValue:{numberValue:0}}}).stats.length===0,"displayed blank not zero");
check(rows([{values:[{formattedValue:"Item Name"},{formattedValue:"New Header"}]},{values:[{formattedValue:"Item"},{formattedValue:"Value"}]}])[0]["New Header"].formattedValue==="Value","header discovery");
let ambiguous=false;try{n({"Universal Peirce":1,"Universal Pierce":2})}catch(e){ambiguous=true}check(ambiguous,"ambiguous headers reject");
let plan=p({records:[{id:"syn",name:"Synthetic Staff",school:"Fire",level:45,slot:"Wand",tier:2,variant:"Deluxe"}]},[raw]);check(plan.records[0].disposition==="review-exact-match"&&plan.records[0].canonicalIds[0]==="syn","stable matching");
const hist=[{key:plan.records[0].key,raw}];check(p({records:[]},[Object.fromEntries([...Object.entries(raw).reverse(),["Future blank",null]])],hist).records[0].disposition==="unchanged","reorder blank addition no duplicate");
let revised={...raw,"New mechanic":"revised"};let rp=p({records:[]},[revised],hist).records[0];check(rp.disposition==="review-revision"&&rp.previous["New mechanic"]==="original text"&&rp.normalized.unknown["New mechanic"]==="revised","revision preserves both");
check(p({records:[]},[raw,raw]).records[1].disposition==="review-duplicate-response-key","duplicate batch guard");
check(p({records:[{id:"syn",name:"Synthetic Staff",school:"Fire",level:45,slot:"Wand",tier:2,variant:"Deluxe"}]},[{...raw,Variant:"Other"}]).records[0].disposition==="review-family-or-variant","variant differs");
check(p({records:[]},[raw]).mode.includes("no production import"),"dry-run only");
for(const school of ["Balance","Death","Fire","Ice","Life","Myth","Storm","Universal"])check(n({"School":school,"Level":"1+","Slot":"Hat"}).school===school,"school "+school);
for(const slot of ["Hat","Robe","Boots","Wand","Athame","Ring","Amulet","Deck"])check(n({"School":"Life","Level":90,"Slot":slot}).slot===slot,"slot "+slot);
const orig=JSON.stringify(catalog);const pilot=fixture.records.map(e=>e.originalResponse);const plans=p(catalog,pilot);check(plans.records.length===8&&plans.records.every(e=>e.disposition==="review-exact-match"),"eight original pilot identities match");
for(const f of fixture.records){const q=n(f.originalResponse);const record=catalog.records.find(r=>r.id===f.canonicalId);check(record&&key(record)===key(q)&&record.crownsOnly===true,"pilot identity & published flag "+q.name)}
const again=legacy.applyPilot(catalog,pilot,legacy.published);check(JSON.stringify(again.catalog)===orig&&again.evidence.length===0,"original pilot exact reimport");
check(JSON.stringify(catalog)===orig,"catalog never mutated");
return count}
const count=runTests({normalizeResponse,planIntake,identityKey,makeRows},catalog,fixture,{applyPilot,published});console.log("Equipment intake regression: "+count+" assertions passed");
