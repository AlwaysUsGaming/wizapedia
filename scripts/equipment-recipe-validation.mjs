// EQUIP-R-C02/C03/C04: pure Wizard404 manifest inspection; no CLI side effects.
function inspectRecipeReferences(manifest){
 const errors=[],warnings=[];let applicable=0,outputEvidence=0;
 const object=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
 const recipeURL=v=>typeof v==="string"&&/^https:\/\/(?:www\.)?wizard404\.com\/recipe\/[0-9]+\/?$/.test(v);
 const gearURL=v=>typeof v==="string"&&/^https:\/\/(?:www\.)?wizard404\.com\/gear\/[0-9]+\/?$/.test(v);
 const normalize=v=>v.replace("https://www.","https://").replace(/\/$/,"");
 const same=(a,b)=>recipeURL(a)&&recipeURL(b)&&normalize(a)===normalize(b);
 if(!object(manifest)||!Array.isArray(manifest.records)||manifest.records.length===0)return {errors:["Manifest must contain a nonempty records array"],warnings,applicable,outputEvidence};
 for(const [i,r] of manifest.records.entries()){
  if(!object(r)||typeof r.canonicalId!=="string"||!r.canonicalId.trim()||typeof r.name!=="string"||!r.name.trim()){errors.push(`records[${i}]: invalid record identity`);continue;}
  if((r.acquisition!==undefined&&!object(r.acquisition))||(r.published!==undefined&&!object(r.published))||(r.published?.fields!==undefined&&!object(r.published.fields))){errors.push(`${r.canonicalId}: invalid acquisition/published structure`);continue;}
  const recipe=r.acquisition?.recipe,fields=r.published?.fields??{},published=fields.craftRecipe?.value,id=r.canonicalId;
  const hasRecipe=r.acquisition&&Object.hasOwn(r.acquisition,"recipe"),hasFields=Object.keys(fields).some(k=>k==="craftRecipe"||k.startsWith("recipe"));
  if(!hasRecipe&&!hasFields)continue;
  applicable++;
  if(!object(recipe)||!recipeURL(recipe.url))errors.push(`${id}: normalized recipe URL must be a recipe page`);
  if(!recipeURL(published))errors.push(`${id}: published recipe value must be a recipe page`);
  if(recipeURL(recipe?.url)&&recipeURL(published)&&!same(recipe.url,published))errors.push(`${id}: recipe URL differs from published recipe value`);
  if(r.published?.source?.url&&!gearURL(r.published.source.url))errors.push(`${id}: published equipment URL must be a gear page`);
  for(const [key,field] of Object.entries(fields))if(key.startsWith("recipe")&&(!object(field)||!same(field.source,published)))errors.push(`${id}: ${key} provenance must match recipe`);
  const out=recipe?.output,field=fields.recipeOutput;
  if(out!==undefined||field!==undefined){
   if(!object(out)||out.name!==r.name||out.section!=="Items Created"||!same(out.source,published)||!object(field)||field.value!==r.name||!same(field.source,published))errors.push(`${id}: output evidence must name intended item and match recipe source`);
   else outputEvidence++;
  }else warnings.push(`${id}: no captured recipe output identity evidence; internal consistency only`);
 }
 return {errors,warnings,applicable,outputEvidence};
}
export {inspectRecipeReferences};
export function validateRecipeReferences(manifest){return inspectRecipeReferences(manifest).errors;}
