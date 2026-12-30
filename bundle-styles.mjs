// Build the static output in Vercel's disposable checkout. Keep authoring
// individual stylesheets. Preserve their original cascade and root-relative URLs.
import { readFileSync as read, writeFileSync as write, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const files = ['index.html', ...readdirSync('dist/_routes').filter(f=>f.endsWith('.html')).map(f=>'_routes/'+f)];
const candidates = /<link\b[^>]*>/gi;
for (const file of files) {
  const path='dist/'+file;
  const original=read(path,'utf8');
  const parts=[];
  let bundled=original.replace(candidates,tag=>{
    const url=tag.match(/href="([^"]+)"/i)?.[1];
    if (!url) return tag;
    if (/rel="preconnect"/.test(tag) && /^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(url)) return '';
    if (!/rel="stylesheet"/.test(tag) || /\b(media|disabled|integrity)=/.test(tag)) return tag;
    let css;
    if (/^https:\/\/fonts\.googleapis\.com\/css2\?family=Cormorant\+Garamond:/.test(url)) {
      css=url.includes('ital,')?'fonts/studio-faces.css':'fonts/article-faces.css';
    } else if (/^\.?\/[\w-]+\.css$/.test(url) && !url.startsWith('/site-')) {
      css=url.split('/').pop();
    } else return tag;
    parts.push(read('dist/'+css,'utf8'));
    return parts.length===1?'<!-- site-css -->':'';
  });
  if (!parts.length) continue;
  const css=parts.join('\n');
  const name='site-'+createHash('sha256').update(css).digest('hex').slice(0,12)+'.css';
  write('dist/'+name,css);
  bundled=bundled.replace('<!-- site-css -->','<link rel="stylesheet" href="/'+name+'">');
  write(path,bundled);
}
