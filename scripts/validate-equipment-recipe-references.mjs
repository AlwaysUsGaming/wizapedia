// EQUIP-R-C01: validate normalized Wizard404 individual recipe references.
// Usage: node scripts/validate-equipment-recipe-references.mjs <manifest.json> [more manifests]
import {readFileSync} from 'node:fs';
function validateRecipeReferences(manifest){
 const errors=[];
 const recipeURL=v=>typeof v==="string"&&/^https:\/\/(?:www\.)?wizard404\.com\/recipe\/[0-9]+\/?$/.test(v);
 const equipmentURL=v=>typeof v==="string"&&/^https:\/\/(?:www\.)?wizard404\.com\/gear\/[0-9]+\/?$/.test(v);
 const normalize=v=>v.replace("https://www.","https://").replace(/\/$/,"");
 for(const r of manifest.records??[]){
  const recipe=r.acquisition?.recipe, fields=r.published?.fields??{}, published=fields.craftRecipe?.value;
  if(!recipe&&!published)continue;
  const id=r.canonicalId??r.name;
  if(!recipeURL(recipe?.url))errors.push(`${id}: normalized recipe URL must be a recipe page`);
  if(!recipeURL(published))errors.push(`${id}: published recipe value must be a recipe page`);
  if(recipeURL(recipe?.url)&&recipeURL(published)&&normalize(recipe.url)!==normalize(published))errors.push(`${id}: recipe URL differs from published recipe value`);
  if(r.published?.source?.url&&!equipmentURL(r.published.source.url))errors.push(`${id}: published equipment URL must be a gear page`);
  for(const [key,field] of Object.entries(fields))if(key.startsWith("recipe")&&(!recipeURL(field.source)||(recipeURL(published)&&normalize(field.source)!==normalize(published))))errors.push(`${id}: ${key} provenance must match recipe`);
 }
 return errors;
}
const files=process.argv.slice(2);if(!files.length){console.error('Provide at least one manifest');process.exitCode=2;}else{let failures=0;for(const file of files){try{const errors=validateRecipeReferences(JSON.parse(readFileSync(file,'utf8')));failures+=errors.length;console.log(file+': '+errors.length+' error(s)');for(const error of errors)console.error(error);}catch(e){failures++;console.error(file+': '+e.message);}}if(failures)process.exitCode=1;}
export {validateRecipeReferences};
