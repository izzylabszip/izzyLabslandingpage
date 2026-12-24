"use strict";
const pagePaths = {"#top": "/", "#work-glow": "/work/glow", "#work-carenearby": "/work/carenearby", "#work-lami": "/work/lami-nepal", "#work-amit": "/work/amit-blends", "#all-work": "/work", "#what-we-do": "/what-we-do", "#about-us": "/about-us", "#latest-news": "/latest-news", "#contact": "/contact", "#world-originals": "/ventures", "#world-clients": "/clients"};
function routeId() { return Object.keys(pagePaths).find(id => pagePaths[id] === (location.pathname.replace(/\/$/, '') || '/')) || '#top'; }
function pagePath(id) { return pagePaths[id] || id; }
function navigatePage(id) {
 const path = pagePath(id);
 if (path === '/work/amit-blends') { location.assign(path); return; }
 if (location.pathname !== path || location.hash) history.pushState(null, '', path);
 routeView();
}
if (location.hash === '#work-amit') location.replace(pagePath('#work-amit'));
else if (pagePaths[location.hash]) history.replaceState(null, '', pagePaths[location.hash]);
document.addEventListener('click', event => {
 const link = event.target.closest('a[href]');
 if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
 const url = new URL(link.href);
 if (url.origin !== location.origin || !Object.values(pagePaths).includes(url.pathname) || url.hash) return;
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

// Populate the existing journal section without replacing shared page templates.
function populateLatestNews() {
 const list = document.querySelector('#latest-news .news-empty');
 if (!list || list.dataset.journalReady) return;
 const entries = [
  {url: '/latest-news/what-to-automate-first-sudbury', title: 'What should a Sudbury business automate first?', summary: 'Three practical workflows and a simple way to test whether automation is worth it.', date: 'December 24, 2026'},
  {url: '/latest-news/build-your-first-app-sudbury', title: 'Before you build your first app in Sudbury', summary: 'How to define a useful first version, test a prototype and find local entrepreneurship resources.'}
 ];
 const articles = entries.map(entry => {
  const article = document.createElement('article');
  const heading = document.createElement('h2');
  heading.style.cssText = 'font:400 clamp(25px,3.2vw,44px)/1.12 var(--display);margin:10px 0 12px;letter-spacing:-.025em';
  const a = document.createElement('a'); a.href = entry.url; a.textContent = entry.title; a.style.textDecoration = 'underline'; a.style.textUnderlineOffset = '5px';
  const summary = document.createElement('p'); summary.textContent = entry.summary; summary.style.color = 'inherit'; summary.style.opacity = '.82';
  article.style.cssText = 'padding:0 0 32px;max-width:760px';
  if (entry.date) { const time = document.createElement('time'); time.dateTime='2026-12-24'; time.textContent=entry.date; article.append(time); }
  heading.append(a); article.append(heading,summary); return article;
 });
 list.replaceChildren(...articles); list.dataset.journalReady = '1';
}
populateLatestNews();
