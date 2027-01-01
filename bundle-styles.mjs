// Build the static output in Vercel's disposable checkout. Keep authoring
// individual stylesheets. Preserve their original cascade and root-relative URLs.
import { readFileSync as read, writeFileSync as write, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildCss } from './css-build/build-css.mjs';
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
  const isHome=file==='index.html';
  const {full:css,critical}=buildCss(parts.join('\n'),isHome);
  const name='site-'+createHash('sha256').update(css).digest('hex').slice(0,12)+'.css';
  write('dist/'+name,css);
  // Use the single bundled CSS on non-home pages; inline it on the home page
  // after the responsive image preload. Preserve CSS order and the normal cascade.
  if(isHome) {
    if (/<\/style/i.test(css)) throw new Error('Unsafe inline CSS');
    bundled=bundled.replace('<!-- site-css -->','');
    const initial=critical||css;
    const loader=critical?read('css-build/loader.js','utf8').replace('__FULL_STYLESHEET__',JSON.stringify('/'+name)):'';
    if (/<\/style/i.test(initial)||/<\/script/i.test(loader))throw new Error('Unsafe inline assets');
    bundled=bundled.replace('<meta name="theme-color"',()=>'<style id="site-css">'+initial+'</style>'+ (loader?'<script>'+loader+'</script>':'')+'\n    <meta name="theme-color"');
    console.log('Home CSS: '+initial.length+' of '+css.length+' minified bytes'+(critical?' (split)':' (full fallback)'));
    if(critical){
      const deferred=new Set(['/news-editorial.js','./care-journey.js','./case-motion.js','./studio.js','./team-globe.js']);
      bundled=bundled.replace(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g,(tag,src)=>deferred.has(src)?'':tag);
    }
  } else {
    bundled=bundled.replace('<!-- site-css -->','<link rel="stylesheet" href="/'+name+'">');
  }
  const homeSizes="(orientation: landscape) and (max-height: 500px) and (max-width: 966px) min(66vw, 96vh), (max-width: 780px) min(76.32vw, 81.4vh), min(67.2vw, 119.5vh)";
  const avifSet="/assets/infinity-560.avif 560w, /assets/infinity-640.avif 640w, /assets/infinity-810.avif 810w, /assets/infinity-960.avif 960w, /assets/infinity-1080.avif 1080w, /assets/infinity-1280.avif 1280w, /assets/infinity-1620.avif 1620w";
  bundled=bundled.replace(/<img class="infinity-image"[^>]+>/,tag=>{
    const actual=tag.match(/sizes="([^"]+)"/)?.[1];
    if(!actual)throw new Error('Missing responsive infinity image sizes');
    const sizes=isHome?homeSizes:actual;
    const img=isHome?tag.replace(/sizes="[^"]+"/,'sizes="'+sizes+'"'):tag;
    return '<picture class="infinity-picture"><source type="image/avif" srcset="'+avifSet+'" sizes="'+sizes+'">'+img+'</picture>';
  });
  if(isHome) bundled=bundled.replace(/<link rel="preload" as="image" type="image\/webp"[^>]+>/,()=>'<link rel="preload" as="image" type="image/avif" fetchpriority="high" imagesrcset="'+avifSet+'" imagesizes="'+homeSizes+'">');
  bundled=bundled.replaceAll('/navigation-d633a65ee48b.js','/navigation-066ae2919234.js');
  bundled=bundled.replaceAll('src="./routes.js"','src="./routes.js?v=css-split1"').replaceAll('src="./script.js"','src="./script.js?v=clock2"').replaceAll('src="./care.js?v=studio6"','src="./care.js?v=css-split1"');
  // Keep a single readable time alongside the aria-hidden animated rows.
  bundled=bundled.replace(
    '<time class="header-location" id="live-clock" aria-label="Current time in New York">',
    '<time class="header-location" id="live-clock"><span class="clock-text" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap"></span>'
  );
  if (isHome) {
    // Discover the visible Latin faces immediately after the hero image.
    const fonts=['dm-sans','rP2Yp2ywxg089UriI5-g4vlH9VoD8Cmcqbu0-K4','co3umX5slCNuHLi8bLeY9MK7whWMhyjypVO7abI26QOD_v86KnTOig'];
    const hints=fonts.filter(font=>css.includes('/fonts/'+font+'.woff2')).map(font=>
      '<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/'+font+'.woff2">'
    ).join('\n');
    bundled=bundled.replace('<style id="site-css">',hints+'\n<style id="site-css">');
    // Preserve the original execution order ahead of analytics and Lenis.
    const scripts=[];
    const remaining=bundled.replace(/<script src="([^"]+)"><\/script>/g,(tag,url)=>{
      if (!/^\.?\/(?:navigation-[a-f0-9]+|case-studies|routes|script|breadcrumbs|care)\.js(?:\?.*)?$/.test(url)) return tag;
      scripts.push(tag.replace('<script ', '<script defer '));
      return '';
    });
    const marker='<script defer src="/analytics.js">';
    if (scripts.length===6 && remaining.includes(marker)) bundled=remaining.replace(marker,scripts.join('\n')+'\n'+marker);
  }
  write(path,bundled);
}
