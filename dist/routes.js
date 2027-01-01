"use strict";
const pagePaths = {"#top": "/", "#work-glow": "/work/glow", "#work-carenearby": "/work/carenearby", "#work-lami": "/work/lami-nepal", "#work-amit": "/work/amit-blends", "#all-work": "/work", "#what-we-do": "/what-we-do", "#about-us": "/about-us", "#latest-news": "/latest-news", "#contact": "/contact", "#careers": "/careers", "#world-originals": "/ventures", "#world-clients": "/clients"};
history.scrollRestoration = "manual";
function routeId() { return Object.keys(pagePaths).find(id => pagePaths[id] === (location.pathname.replace(/\/$/, '') || '/')) || '#top'; }
function pagePath(id) { return pagePaths[id] || id; }
function navigatePage(id) {
 const path = pagePath(id);
 if (path === '/work/amit-blends' || (['/contact','/careers'].includes(path) && location.pathname !== path) || (['/contact','/careers'].includes(location.pathname) && location.pathname !== path)) { if (typeof closeMenu === 'function') closeMenu(false,true); location.assign(path); return; }
 const styles=window.izzyPageStyles;
 const ticket=styles?.begin();
 if(path!=='/'&&styles&&!styles.ready){
  styles.ensure().then(()=>{
   if(styles.current(ticket))navigatePage(id);
  }).catch(()=>{if(styles.current(ticket))location.assign(path)});
  return;
 }
 if (location.pathname !== path || location.hash) history.pushState(null, '', path);
 routeView();
}
if (['#work-amit','#contact','#careers'].includes(location.hash)) location.replace(pagePath(location.hash));
else if (pagePaths[location.hash]) history.replaceState(null, '', pagePaths[location.hash]);
document.addEventListener('click', event => {
 const link = event.target.closest('a[href]');
 if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
 const url = new URL(link.href);
 if (url.origin !== location.origin || !Object.values(pagePaths).includes(url.pathname) || url.hash || (url.pathname === '/contact' && url.search)) return;
 event.preventDefault();
 if (url.pathname === '/contact') openEnquiry(); else navigatePage(url.pathname);
});
window.addEventListener('popstate', () => routeView());

document.addEventListener('contentroutechange', () => {
 const id = routeId();
 const canonical = document.querySelector('link[rel="canonical"]');
 if (canonical) canonical.href = new URL(pagePath(id), 'https://izzylabs.ca').href;
 const existing = document.getElementById('services-faq');
 if (id !== '#what-we-do') {
   existing?.remove();
   return;
 }
 if (existing) return;
 const faq = document.createElement('script');
 faq.id = 'services-faq';
 faq.type = 'application/ld+json';
 faq.textContent = JSON.stringify({"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":"Do you offer LLM integration consultancy in Canada?","acceptedAnswer":{"@type":"Answer","text":"Yes. izzyLabs works with Canadian businesses to add LLM-powered features and AI agents to the tools they already use — connecting models, data, and workflows, with clear permissions, human approval, and evaluation built in."}}]});
 document.head.appendChild(faq);
});

// Reuse the static Latest News layout when navigating from another shell route.
function populateLatestNews() {
 const page = document.getElementById('latest-news');
 if (!page || page.querySelector('.editorial-news')) return;
 page.innerHTML = `<section class="editorial-news" id="news-editorial-content"><h1 id="news-title" tabindex="-1" class="news-headline"><span class="news-line">We build things that run</span> <span class="news-amp">&amp;</span> <span class="news-line">We write words that spark thought.</span> </h1><div class="filters" role="group" aria-label="Filter articles"><div><span>Filters</span><button type="button" data-filter="Web" aria-pressed="false">Web</button><button type="button" data-filter="Apps" aria-pressed="false">Apps</button><button type="button" data-filter="Design" aria-pressed="false">Design</button><button type="button" data-filter="AI" aria-pressed="false">AI</button><button type="button" data-filter="Automation" aria-pressed="false">Automation</button></div><span role="status" id="result-count" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></span></div><div class="stories"><a class="story" href="/latest-news/compare-website-quotes-sudbury" data-tags="Web" data-draft="true"><div class="row"><div><p class="credit">izzyLabs</p><h2>How to Compare Website Development Quotes in Sudbury</h2><div class="meta"><span>Web</span><time datetime="2026-12-27">27 December 2026</time></div></div><div class="hover-art sudbury-photo" aria-hidden="true" style="--position:50% 45%;--mobile-position:50% 46%"><img src="/assets/news/sudbury-rothschild-new.webp" alt="" decoding="async" loading="lazy"><span class="hover-credit">Platttenbau · CC BY 4.0</span></div></div></a><a class="story" href="/latest-news/ai-agents-vs-traditional-automation" data-tags="AI Automation" data-draft="true"><div class="row"><div><p class="credit">izzyLabs</p><h2>AI Agents vs. Traditional Automation for Small Businesses</h2><div class="meta"><span>AI &amp; automation</span><time datetime="2026-12-27">27 December 2026</time></div></div><div class="hover-art sudbury-photo" aria-hidden="true" style="--position:50% 50%;--mobile-position:50% 50%"><img src="/assets/news/sudbury-nickel.webp" alt="" decoding="async" loading="lazy"><span class="hover-credit">Ryan Sharpe · CC BY-SA 4.0</span></div></div></a><a class="story" href="/latest-news/when-to-redesign-website-sudbury" data-tags="Web Design" data-draft="true"><div class="row"><div><p class="credit">izzyLabs</p><h2>When Should a Sudbury Business Redesign Its Website?</h2><div class="meta"><span>Design</span><time datetime="2026-12-27">27 December 2026</time></div></div><div class="hover-art sudbury-photo" aria-hidden="true" style="--position:50% 50%;--mobile-position:50% 50%"><img src="/assets/news/sudbury-architecture2.webp" alt="" decoding="async" loading="lazy"><span class="hover-credit">JasonParis from Toronto, Canada · CC BY 2.0</span></div></div></a><a class="story" href="/latest-news/what-to-automate-first-sudbury" data-tags="Automation" data-draft="false"><div class="row"><div><p class="credit">izzyLabs</p><h2>What should a Sudbury business automate first?</h2><div class="meta"><span>Automation</span><time datetime="2026-12-24">24 December 2026</time></div></div><div class="hover-art sudbury-photo" aria-hidden="true" style="--position:50% 46%;--mobile-position:50% 46%"><img src="/assets/news/sudbury-durham.webp" alt="" decoding="async" loading="lazy"><span class="hover-credit">Rick Sasseville · CC BY-SA 3.0</span></div></div></a><a class="story" href="/latest-news/build-your-first-app-sudbury" data-tags="Apps Design" data-draft="false"><div class="row"><div><p class="credit">izzyLabs</p><h2>Before you build your first app in Sudbury</h2><div class="meta"><span>Product</span><time datetime="2026-12-21">21 December 2026</time></div></div><div class="hover-art sudbury-photo" aria-hidden="true" style="--position:50% 53%;--mobile-position:50% 50%"><img src="/assets/news/sudbury-science-north.webp" alt="" decoding="async" loading="lazy"><span class="hover-credit">Platttenbau · CC BY 4.0</span></div></div></a></div><section class="newsletter" aria-labelledby="official-news"><h2 id="official-news">Let’s make it official</h2><p>Get news and insights from izzyLabs.</p><div class="newsletter-action"><a class="news-send" href="https://4b9c84e0.sibforms.com/serve/MUIFAOcUYzhuRVDX_5Sws1To7h8sHo7YA6GOaoFLngXwJ4lQYcvVd3tYChwierlTXp4-Gjx4984_cUleqwMLqJhx2F1xGcJz5aYwjfwOifTkRD4p9wlIngeBnGkMHCUknDLDcdbRfFxdxwBi-N19FQyCMvfkUC_-Mld-OQpVJVle3K2eNzBsflvAYjTiKgHQyNXsPi3DzU4LfDMKkw==" target="_blank" rel="noopener">Subscribe</a></div></section><footer class="care-contact-footer" aria-labelledby="news-help-title">
          <div class="care-footer-sky" aria-hidden="true"></div>
          <div class="care-help"><h2 id="news-help-title">How can<br>we help?</h2><div class="care-help-links">
            <button type="button" data-open-enquiry>Work together <span aria-hidden="true">↗</span></button>
            <button type="button" data-care-info="careers">Join our team <span aria-hidden="true">↗</span></button>
            <button type="button" data-open-enquiry>Just say hello <span aria-hidden="true">↗</span></button>
          </div></div>
          <div class="care-footer-bottom"><a href="/" class="care-footer-brand" aria-label="izzyLabs home">izzyLabs</a><nav aria-label="Social media"><button type="button" aria-disabled="true" title="Link coming soon">LinkedIn</button><button type="button" aria-disabled="true" title="Link coming soon">Instagram</button><button type="button" aria-disabled="true" title="Link coming soon">X</button><button type="button" aria-disabled="true" title="Link coming soon">Medium</button></nav><nav aria-label="Company"><button type="button" data-care-info="careers">Careers</button><button type="button" data-open-enquiry>Contact</button></nav><nav aria-label="Information"><button type="button" data-care-info="privacy">Privacy</button><button type="button" data-care-info="accessibility">Accessibility</button></nav></div>
        </footer></section>`;
}
populateLatestNews();

