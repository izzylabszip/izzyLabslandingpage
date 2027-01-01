(()=>{
  const path=__FULL_STYLESHEET__;
  const critical=document.getElementById('site-css');
  let cssReady=false,featuresReady=false,cssPending=null,featurePending=null,seq=0;
  const prepareCss=()=>{
    if(cssReady)return Promise.resolve();
    if(cssPending)return cssPending;
    cssPending=new Promise((resolve,reject)=>{
      const link=document.createElement('link');
      link.rel='stylesheet';link.href=path;
      link.onload=()=>{cssReady=true;critical?.remove();resolve()};
      link.onerror=()=>{link.remove();cssPending=null;reject(new Error('Unable to load page styles'))};
      document.head.append(link);
    });
    return cssPending;
  };
  // These scripts only initialize destination-page features. Keep their original
  // behavior on direct-route loads; initialize once on shared-shell navigation.
  const features=[
    ['/news-editorial.js',false],
    ['/care-journey.js',true],
    ['/case-motion.js',false],
    ['/studio.js',false],
    ['/team-globe.js',true]
  ];
  const loaded=new Map();
  function loadScript(url,module){
    if(loaded.has(url))return loaded.get(url);
    const promise=new Promise((resolve,reject)=>{
      const element=document.createElement('script');
      if(module)element.type='module';
      element.async=true;element.src=url;
      element.onload=resolve;
      element.onerror=()=>{element.remove();loaded.delete(url);reject(new Error('Unable to initialize page features'))};
      document.body.append(element);
    });
    loaded.set(url,promise);return promise;
  }
  function prepareFeatures(){
    if(featuresReady)return Promise.resolve();
    if(featurePending)return featurePending;
    const shellReady=document.readyState==='loading'?new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true})):Promise.resolve();
    featurePending=shellReady.then(()=>Promise.all(features.map(([url,module])=>loadScript(url,module))))
      .then(()=>{featuresReady=true})
      .catch(error=>{featurePending=null;throw error});
    return featurePending;
  }
  const ensure=()=>Promise.all([prepareCss(),prepareFeatures()]);
  window.izzyPageStyles={get ready(){return cssReady&&featuresReady},ensure,begin:()=>++seq,current:ticket=>ticket===seq,cancel:()=>{seq++}};
  const routes=new Set(['/what-we-do','/about-us','/latest-news','/work','/work/glow','/work/carenearby','/work/lami-nepal','/ventures','/clients']);
  const warm=e=>{
    const a=e.target.closest?.('a[href]');
    if(!a||a.target||a.hasAttribute('download'))return;
    const u=new URL(a.href,location.href);
    if(u.origin===location.origin&&routes.has(u.pathname))prepareCss().catch(()=>{});
  };
  for(const type of ['pointerover','pointerdown','focusin'])document.addEventListener(type,warm,{capture:true,passive:true});
  window.addEventListener('popstate',()=>window.izzyPageStyles.cancel(),true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')window.izzyPageStyles.cancel()},true);
  document.addEventListener('click',e=>{if(e.target.closest?.('.menu-toggle,[data-open-enquiry]'))window.izzyPageStyles.cancel()},true);
})();
