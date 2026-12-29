/**
 * Piloto Kia — descarrega os PDFs listados em `.cache/kia-specs-pdfs.json`.
 *
 * Uso (na raiz do projeto, depois de `node scripts/kia_pdf_index.mjs`):
 *   node scripts/kia_pdf_download.mjs
 *
 * Guarda tudo em `.cache/kia-pdfs/<nome-do-pdf>` (ignora `EU-Data-Act`).
 * Ficheiros já existentes com mais de 10 KB não são descarregados de novo.
 */
import fs from 'fs';
import path from 'path';
const data=JSON.parse(fs.readFileSync('.cache/kia-specs-pdfs.json','utf8'));
const files=new Map();
for(const row of data){
  for(const p of row.pdfs){
    if(/EU-Data-Act/i.test(p)) continue;
    const base=p.split('/').pop();
    if(!files.has(p)) files.set(p, []);
    files.get(p).push(row.url.replace('https://kia.pt/modelos/','').replace('/especificacoes/',''));
  }
}
console.log('unique pdfs', files.size);
fs.mkdirSync('.cache/kia-pdfs', {recursive:true});
let ok=0, fail=0;
for(const [url, models] of files){
  const name=decodeURIComponent(url.split('/').pop()).replace(/[^\w.\-]+/g,'_');
  const dest=path.join('.cache/kia-pdfs', name);
  if(fs.existsSync(dest) && fs.statSync(dest).size>10000){ ok++; continue; }
  try{
    const res=await fetch(url, {headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36','referer':'https://kia.pt/'}});
    if(!res.ok){ console.log('HTTP',res.status,url); fail++; continue; }
    const buf=Buffer.from(await res.arrayBuffer());
    if(buf.slice(0,4).toString()!=='%PDF'){ console.log('NOT PDF',url, buf.slice(0,20).toString()); fail++; continue; }
    fs.writeFileSync(dest, buf);
    ok++;
    console.log('OK', name, buf.length, 'models=', models.join('|'));
  }catch(err){ console.log('ERR',url,String(err)); fail++; }
  await new Promise(r=>setTimeout(r,500));
}
console.log('done ok',ok,'fail',fail);
