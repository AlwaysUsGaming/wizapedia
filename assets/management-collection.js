/* Management collection flags: local to this browser, never official verification. */
(function(){
 const prefix="wizapedia:management-collection:v1:";
 window.managementCollection=function(scope,onChange){
  const key=prefix+scope;let flags=new Set(),persistent=true;
  try{const saved=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(saved))flags=new Set(saved.filter(v=>typeof v==="string"));}catch(e){persistent=false;}
  const listeners=new Set();
  function sync(){for(const fn of listeners)fn();if(onChange)onChange();}
  function save(){try{localStorage.setItem(key,JSON.stringify([...flags]));persistent=true;}catch(e){persistent=false;}sync();}
  window.addEventListener("storage",e=>{if(e.key===key||e.key===null){try{const v=JSON.parse(localStorage.getItem(key)||"[]");flags=new Set(Array.isArray(v)?v.filter(x=>typeof x==="string"):[]);persistent=true;}catch(err){persistent=false;}sync();}});
  return {has:id=>flags.has(String(id)),count:ids=>ids.filter(id=>flags.has(String(id))).length,persistent:()=>persistent,clearBindings:()=>listeners.clear(),attach(row,id,name){
    id=String(id);
    const label=document.createElement("label");label.className="collection-toggle";
    const input=document.createElement("input");input.type="checkbox";input.setAttribute("aria-label","Collected: "+name);
    const caption=document.createElement("span");caption.textContent="Collected";
    label.append(input,caption);row.prepend(label);
    const refresh=()=>{input.checked=flags.has(id);row.classList.toggle("management-collected",input.checked);caption.textContent=input.checked?"Collected ✓":"Collected";};
    input.addEventListener("change",()=>{if(input.checked)flags.add(id);else flags.delete(id);save();});
    listeners.add(refresh);refresh();return input;
  }};
 };
})();