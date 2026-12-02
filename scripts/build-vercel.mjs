import {readFile,mkdir,writeFile} from 'node:fs/promises';
await mkdir('public',{recursive:true});
const css=await readFile('web/style.css','utf8'),js=await readFile('web/app.js','utf8');
const html=(await readFile('web/index.html','utf8')).replace('/*STYLE*/',()=>css).replace('/*APP*/',()=>js);
await writeFile('public/index.html',html);
