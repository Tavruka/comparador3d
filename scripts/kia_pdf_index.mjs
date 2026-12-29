/**
 * Piloto Kia — descobre os PDFs ligados nas páginas de especificações arquivadas.
 *
 * Uso (na raiz do projeto):
 *   node scripts/kia_pdf_index.mjs
 *
 * Lê os URLs `https://kia.pt/modelos/kia-*/especificacoes` do índice do
 * arquivo (`.cache/vehicle-text/index.ndjson`), abre cada página (rede) e
 * guarda em `.cache/kia-specs-pdfs.json` os links `.pdf` encontrados.
 * Os PDFs `EU-Data-Act` devem ser ignorados nas etapas seguintes.
 */
import fs from 'fs';
const raw=fs.readFileSync('.cache/vehicle-text/index.ndjson','utf8').replace(/^\uFEFF/,'');
const entries=raw.split(/\n/).filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);
const set=new Map();
for(const e of entries){ if(/^https:\/\/kia\.pt\/modelos\/kia-[^/]+\/especificacoes\/?$/.test(e.url)){ const u=e.url.replace(/\/$/,''); set.set(u, e); } }
const urls=[...set.keys()];
console.log('to fetch', urls.length);
const out=[];
for(const url of urls){
  try{
    const res=await fetch(url+'/', {headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'}});
    const html=await res.text();
    const links=[...html.matchAll(/href="([^"]+\.pdf[^"]*)"/gi)].map(m=>m[1].replace(/&amp;/g,'&'));
    const uniq=[...new Set(links)];
    out.push({url,status:res.status,pdfs:uniq});
    console.log(res.status, url.replace('https://kia.pt/modelos/',''), 'pdfs=', uniq.length, uniq[0]||'');
  }catch(err){ out.push({url,error:String(err)}); console.log('ERR',url,String(err)); }
  await new Promise(r=>setTimeout(r,700));
}
fs.writeFileSync('.cache/kia-specs-pdfs.json', JSON.stringify(out,null,2));
console.log('written');
