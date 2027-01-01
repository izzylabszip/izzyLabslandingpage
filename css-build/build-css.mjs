import postcss from 'postcss';
import { transform } from 'lightningcss';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const manifest=JSON.parse(readFileSync(new URL('./critical-excluded.json',import.meta.url),'utf8'));
const excluded=new Set(manifest.selectors);
function minify(css) {
  return transform({filename:'site.css',code:Buffer.from(css),minify:true}).code.toString();
}
export function buildCss(css,isHome) {
  const full=minify(css);
  // Conservative integrity guard: changing source CSS invalidates the tested
  // critical selector manifest. Default to complete minified styling until QA
  // has regenerated the manifest, rather than risking an unstyled page.
  if(!isHome||createHash('sha256').update(css).digest('hex')!==manifest.sha256) {
    return {full,critical:null};
  }
  const root=postcss.parse(css);
  root.walkRules(r=>{if(!(r.parent.type==='atrule'&&/keyframes$/i.test(r.parent.name))&&excluded.has(r.selector))r.remove()});
  function clean(n) {if(!n.nodes)return;for(const x of [...n.nodes]){clean(x);if(x.type==='atrule'&&x.nodes?.length===0)x.remove()}}
  clean(root);
  return {full,critical:minify(root.toString())};
}
