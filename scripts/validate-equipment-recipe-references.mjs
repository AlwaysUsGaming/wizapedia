// Usage: node scripts/validate-equipment-recipe-references.mjs <manifest.json> [more]
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {inspectRecipeReferences} from './equipment-recipe-validation.mjs';
export {inspectRecipeReferences,validateRecipeReferences} from './equipment-recipe-validation.mjs';
export function main(files){if(!files.length){console.error('Provide at least one manifest');return 2;}let failed=false;for(const file of files){try{const r=inspectRecipeReferences(JSON.parse(readFileSync(file,'utf8')));console.log(file+': '+r.errors.length+' error(s), '+r.applicable+' applicable recipes, '+r.outputEvidence+' captured output names');for(const w of r.warnings)console.warn(w);for(const e of r.errors)console.error(e);if(r.errors.length)failed=true;}catch(e){failed=true;console.error(file+': '+e.message);}}return failed?1:0;}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))process.exitCode=main(process.argv.slice(2));
