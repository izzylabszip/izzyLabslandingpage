"use strict";

const projects = {
  glow: {
    title: "Gloww",
    category: "Our original",
    type: "izzyLabs original",
    discipline: "Beauty & self-care",
    tagline: "Beauty bookings, made personal.",
    description: "An upcoming beauty marketplace bringing independent artists, salons and simpler bookings into one experience.",
    meta: ["Product design", "Application development"],
    artWord: "Gloww",
    artLine: "A little time for you.",
    heading: "A little more time for you.",
    overview: "Gloww is being built for customers and independent artists and salons. Greater Sudbury launch is planned for April 2027; local providers have not yet onboarded.",
    roleTitle: "One product, two perspectives.",
    role: "izzyLabs develops Gloww as an original product, bringing together product design and application development. The experience considers both the person making a booking and the artist managing their services.",
    features: [
      ["Discover local artists", "Explore beauty professionals and the services they offer."],
      ["Combine your services", "Bring several services together in one considered booking flow."],
      ["Explore your routine", "Skin-scan features are being developed as part of the product experience."]
    ],
    href: "https://gloww.dev/",
    linkLabel: "Visit Gloww",
    next: "care"
  },
  care: {
    title: "CareNearby",
    category: "Our original",
    type: "izzyLabs original",
    discipline: "Care & community",
    tagline: "Care, closer to home.",
    description: "A care platform helping families explore local personal support workers and the help available around them.",
    meta: ["Product design", "Application development"],
    artWord: "Nearby",
    artLine: "The right support. A little closer.",
    heading: "A clearer starting point for care.",
    overview: "CareNearby is an original izzyLabs product connecting people with personal support workers. It brings care discovery, worker profiles, and available support into a mobile experience.",
    roleTitle: "Designed around people.",
    role: "izzyLabs brings product design and application development together for CareNearby, with a focus on making information clear for people exploring care and support.",
    features: [
      ["Explore nearby support", "Discover personal support workers in the local community."],
      ["Understand the options", "Browse profiles and the support each worker offers."],
      ["Arrange care", "Bring discovery and support-booking journeys into one experience."]
    ],
    href: "https://carenearby.app/",
    linkLabel: "Visit CareNearby",
    next: "lami"
  },
  lami: {
    title: "Lami Nepal",
    category: "Client application",
    type: "Client partnership",
    discipline: "Relationships & connection",
    tagline: "Meaningful connections, made mobile.",
    description: "A mobile application bringing Lami Nepal’s member profiles, discovery, and matchmaking experience together.",
    meta: ["Application design", "Mobile development"],
    artWord: "Lami",
    artLine: "A meaningful connection starts here.",
    heading: "A familiar service, a new experience.",
    overview: "Lami Nepal is a matchmaking business. Its mobile application brings member profiles and discovery into an app experience that supports meaningful connections.",
    roleTitle: "The mobile experience.",
    role: "izzyLabs’ scope is the application design and development for Lami Nepal. The project brings the business’s matchmaking experience into a mobile product.",
    features: [
      ["Member profiles", "Bring member information into a clear application structure."],
      ["Discovery", "Help people explore profiles through a mobile experience."],
      ["Connections", "Support the journeys that connect members and the matchmaking service."]
    ],
    href: "https://laminepal.com.np/",
    linkLabel: "Visit Lami Nepal",
    next: "glow"
  }
};

const stage = document.querySelector("[data-project-stage]");
const projectTabs = [...document.querySelectorAll("[data-project]")];
const worldCards = [...document.querySelectorAll(".world-card")];
const worldTabs = [...document.querySelectorAll("[data-world-tab]")];
const worldCopy = document.querySelector("[data-world-copy]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let activeProject = "glow";
let activeWorld = "originals";
let projectAnimation;

function renderLogo(element, key, title) {
  element.className = "brand-tile " + key + "-tile";
  element.setAttribute("aria-label", title + " app logo");
}

function setProject(key, focusTab = false) {
  const project = projects[key];
  if (!project) return;
  activeProject = key;
  stage.dataset.theme = key;
  stage.setAttribute("aria-labelledby", "tab-" + key);
  stage.querySelector("[data-project-title]").textContent = project.title;
  stage.querySelector("[data-project-category]").textContent = project.category;
  stage.querySelector("[data-project-tagline]").textContent = project.tagline;
  stage.querySelector("[data-project-description]").textContent = project.description;
  stage.querySelector("[data-art-type]").textContent = project.discipline;
  stage.querySelector(".art-topline > span:last-child").textContent = project.type;
  stage.querySelector("[data-art-word]").textContent = project.artWord;
  stage.querySelector("[data-art-line]").textContent = project.artLine;
  stage.querySelector(".feature-art").setAttribute("aria-label", "Explore the " + project.title + " project");
  renderLogo(stage.querySelector("[data-project-logo]"), key, project.title);
  const tags = project.meta.map(label => {
    const tag = document.createElement("span");
    tag.textContent = label;
    return tag;
  });
  stage.querySelector("[data-project-meta]").replaceChildren(...tags);
  projectTabs.forEach(tab => {
    const selected = tab.dataset.project === key;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected && focusTab) tab.focus({ preventScroll: true });
  });
  clearTimeout(projectAnimation);
  stage.classList.remove("is-changing");
  requestAnimationFrame(() => {
    if (reduceMotion.matches) return;
    stage.classList.add("is-changing");
    projectAnimation = setTimeout(() => stage.classList.remove("is-changing"), 520);
  });
}

function setWorld(world, shouldScroll = false) {
  if (!(["originals", "clients"].includes(world))) world = "originals";
  activeWorld = world;
  const visibleTabs = projectTabs.filter(tab => tab.dataset.world === world);
  worldTabs.forEach(tab => {
    const selected = tab.dataset.worldTab === world;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  projectTabs.forEach(tab => {
    const visible = tab.dataset.world === world;
    tab.hidden = !visible;
    if (!visible) tab.setAttribute("aria-selected", "false");
  });
  worldCopy.textContent = world === "clients"
    ? "A selection of products we have shaped alongside founders and teams."
    : "Products we imagine, build, and keep making better — from first sketch to everyday use.";
  if (!visibleTabs.some(tab => tab.dataset.project === activeProject)) setProject(visibleTabs[0].dataset.project);
  if (shouldScroll) document.querySelector("#work").scrollIntoView({ behavior: reduceMotion.matches ? "instant" : "smooth" });
}

function openWork(world) {
  navigatePage("#world-" + world);
}
worldTabs.forEach(tab => tab.addEventListener("click", () => openWork(tab.dataset.worldTab)));

projectTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => setProject(tab.dataset.project));
  tab.addEventListener("keydown", event => {
    let next;
    const visibleTabs = projectTabs.filter(item => item.dataset.world === activeWorld);
    const position = visibleTabs.indexOf(tab);
    if (event.key === "ArrowRight") next = (position + 1) % visibleTabs.length;
    else if (event.key === "ArrowLeft") next = (position - 1 + visibleTabs.length) % visibleTabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = visibleTabs.length - 1;
    else return;
    event.preventDefault();
    setProject(visibleTabs[next].dataset.project, true);
  });
});

const menuButton = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const projectDialog = document.querySelector("#project-detail");
const enquiryDialog = document.querySelector("#project-enquiry");

function syncScrollLock() {
  const menuOpen = menuButton.getAttribute("aria-expanded") === "true";
  document.body.classList.toggle("has-overlay", menuOpen || projectDialog.open || enquiryDialog.open);
}

function closeMenu(returnFocus = false, immediate = false) {
  const wasOpen = menuButton.getAttribute("aria-expanded") === "true";
  if (immediate) mobileMenu.setAttribute("data-route-dismissed", "");
  if (!wasOpen && mobileMenu.inert) return;
  menuButton.setAttribute("aria-expanded", "false");
  mobileMenu.classList.remove("is-open");
  mobileMenu.setAttribute("aria-hidden", "true");
  mobileMenu.inert = true;
  menuButton.querySelector("span").textContent = "Menu";
  document.body.classList.remove("menu-open");
  document.querySelector("main").inert = false;
  syncScrollLock();
  if (wasOpen && returnFocus) menuButton.focus({preventScroll:true});
}

menuButton.addEventListener("click", () => {
  if (menuButton.getAttribute("aria-expanded") === "true") {
    closeMenu(true);
    return;
  }
  mobileMenu.removeAttribute("data-route-dismissed");
  mobileMenu.inert = false;
  menuButton.querySelector("span").textContent = "Close ×";
  document.body.classList.add("menu-open");
  document.querySelector("main").inert = true;
  mobileMenu.classList.add("is-open");
  mobileMenu.setAttribute("aria-hidden", "false");
  menuButton.setAttribute("aria-expanded", "true");
  syncScrollLock();
  mobileMenu.querySelector("a").focus({preventScroll:true});
});

// The route handler owns menu dismissal; do not reset a route twice.
mobileMenu.querySelectorAll("a").forEach(link => link.addEventListener("click", event => {
  if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target) return;
  if (link.origin !== location.origin || !Object.values(pagePaths).includes(link.pathname)) closeMenu(false, true);
}));
document.addEventListener("keydown", event => {
  if (menuButton.getAttribute("aria-expanded") !== "true") return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeMenu(true);
  } else if (event.key === "Tab") {
    const items = [...document.querySelectorAll(".site-header a, .site-header button"), ...mobileMenu.querySelectorAll("a, button")].filter(item => item.getClientRects().length);
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  }
});
window.matchMedia("(min-width: 781px)").addEventListener("change", event => {
  if (event.matches) closeMenu();
});

function renderProjectDetail(key) {
  const project = projects[key];
  projectDialog.querySelector("[data-detail-type]").textContent = project.type;
  projectDialog.querySelector("#project-detail-title").textContent = project.title;
  projectDialog.querySelector("[data-detail-theme]").dataset.detailTheme = key;
  projectDialog.querySelectorAll("[data-detail-field]").forEach(element => {
    element.textContent = project[element.dataset.detailField];
  });
  renderLogo(projectDialog.querySelector("[data-detail-logo]"), key, project.title);
  const features = project.features.map(([title, description]) => {
    const li = document.createElement("li");
    const heading = document.createElement("strong");
    const copy = document.createElement("p");
    heading.textContent = title;
    copy.textContent = description;
    li.append(heading, copy);
    return li;
  });
  projectDialog.querySelector("[data-detail-features]").replaceChildren(...features);
  const link = projectDialog.querySelector("[data-detail-link]");
  link.href = project.href;
  link.replaceChildren(document.createTextNode(project.linkLabel + " "));
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  link.append(arrow);
  const nextButton = projectDialog.querySelector("[data-next-project]");
  nextButton.textContent = "Next project: " + projects[project.next].title + " →";
}

function openProject(key) {
  if (!projects[key]) return;
  if (typeof window.openStudioCase === "function") { window.openStudioCase(key); return; }
  closeMenu(false, true);
  document.body.classList.remove("care-preview-active");
  setWorld(key === "lami" ? "clients" : "originals");
  setProject(key);
  if (key === "care") {
    if (typeof window.openCareCase === "function") { window.openCareCase(); return; }
    if (projectDialog.open) projectDialog.close();
    navigatePage("#work-carenearby");
    return;
  }
  navigatePage(key === "glow" ? "#work-glow" : "#work-lami");
}
document.querySelectorAll("[data-open-project]").forEach(button => button.addEventListener("click", () => openProject(activeProject)));
document.querySelector("[data-next-project]").addEventListener("click", () => openProject(projects[activeProject].next));

document.querySelectorAll("[data-select-work]").forEach(button => button.addEventListener("click", () => {
  const key = button.dataset.selectWork;
  setWorld(key === "lami" ? "clients" : "originals");
  setProject(key, true);
  document.querySelector("#work").scrollIntoView({ behavior: reduceMotion.matches ? "instant" : "smooth" });
}));

function bindDialogClose(dialog, selector) {
  document.querySelector(selector).addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", syncScrollLock);
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}
bindDialogClose(projectDialog, "[data-close-project]");
bindDialogClose(enquiryDialog, "[data-close-enquiry]");

const enquiryForm = document.querySelector("#project-enquiry-form");
enquiryForm.method = "post";
enquiryForm.action = "/api/enquiry";
function openEnquiry(service) {
  window.izzyPageStyles?.cancel();
  closeMenu(false, true);
  if (projectDialog.open) projectDialog.close();
  if (location.pathname.replace(/\/$/,'') !== '/contact') {
    const target = new URL('/contact', location.origin);
    if (service && [...enquiryForm.elements.service.options].some(option => option.value === service)) target.searchParams.set('service', service);
    const from = new URLSearchParams(location.search).get('from');
    if (['web-development-sudbury','ai-integration-canada','software-development-sudbury'].includes(from)) target.searchParams.set('from',from);
    location.assign(target.pathname + target.search);
    return;
  }
  if (service && [...enquiryForm.elements.service.options].some(option => option.value === service)) enquiryForm.elements.service.value = service;
  syncScrollLock();
}
document.querySelectorAll("[data-open-enquiry]").forEach(button => button.addEventListener("click", () => openEnquiry()));
document.querySelectorAll("[data-enquire-service]").forEach(button => button.addEventListener("click", () => openEnquiry(button.dataset.enquireService)));
document.addEventListener('click', event => {
  const button = event.target.closest('[data-care-info="careers"]');
  if (!button) return;
  event.preventDefault(); event.stopImmediatePropagation(); location.assign('/careers');
}, true);
if (location.pathname.replace(/\/$/,'') === '/contact') {
  const service = new URLSearchParams(location.search).get('service');
  if (service && [...enquiryForm.elements.service.options].some(option => option.value === service)) enquiryForm.elements.service.value = service;
}
const header = document.querySelector("[data-header]");
const progress = document.querySelector(".page-progress span");
// Pause the costly ambient reflection briefly during actual navigation input.
let reflectionTimer=0;
const reflectionMark=document.querySelector(".infinity-mark");
// Match the original reflection using pre-baked static colors and a moving mask.
let freezeReflection=null,cancelFrozenReflection=null;
if(reflectionMark && !reduceMotion.matches){
 const base=reflectionMark.querySelector(".infinity-image");
 if(!base.srcset){
  base.sizes="(max-width: 700px) 106vw, min(110vw, 132vh)";
  base.srcset="/assets/infinity-560.webp 560w, /assets/infinity-810.webp 810w, /assets/infinity-1080.webp 1080w, /assets/infinity-1620.webp 1620w";
 }
 const layer=document.createElement("span"); layer.className="infinity-reflection";layer.setAttribute("aria-hidden","true");
 const reflection=new Image();reflection.alt="";reflection.width=1620;reflection.height=971;reflection.decoding="async";
 reflection.fetchPriority="low";reflection.sizes=base.sizes||"(max-width: 700px) 106vw, min(110vw, 132vh)";
 const reflectionPicture=document.createElement("picture");
 const reflectionSource=document.createElement("source");
 const reflectionWebp="/assets/infinity-reflection-560.webp 560w, /assets/infinity-reflection-810.webp 810w, /assets/infinity-reflection-1080.webp 1080w, /assets/infinity-reflection-1620.webp 1620w";
 reflectionSource.type="image/avif";reflectionSource.srcset="/assets/infinity-reflection-560.avif 560w, /assets/infinity-reflection-640.avif 640w, /assets/infinity-reflection-810.avif 810w, /assets/infinity-reflection-960.avif 960w, /assets/infinity-reflection-1080.avif 1080w, /assets/infinity-reflection-1280.avif 1280w, /assets/infinity-reflection-1620.avif 1620w";reflectionSource.sizes=reflection.sizes;
 reflectionPicture.append(reflectionSource,reflection);layer.append(reflectionPicture);reflectionMark.append(layer);
 reflection.srcset=reflectionWebp;reflection.src="/assets/infinity-reflection-1620.webp";
 Promise.all([base.decode(),reflection.decode()]).then(()=>{
  // Only remove the legacy mask if the responsive, silhouette-baked WebP is loaded.
  if(!/\/infinity-(560|640|810|960|1080|1280|1620)\.(?:webp|avif)(?:\?|$)/.test(base.currentSrc)){reflectionMark.classList.add("legacy-shine");layer.remove();return;}
  const old=reflectionMark.getAnimations({subtree:true}).find(a=>a.animationName==="chrome-reflection");
  if(old&&typeof old.currentTime==="number")layer.style.setProperty("--reflection-phase",(-old.currentTime/1000)+"s");
  reflectionMark.setAttribute("data-reflection-ready","");
  // During navigation, composite the current paused phase as a single texture.
  // Rendering happens in a Worker: neither pointer input nor the first frame waits.
  if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return;
  const snapshot=document.createElement("canvas");snapshot.className="infinity-frozen";snapshot.setAttribute("aria-hidden","true");
  const renderer=snapshot.getContext("bitmaprenderer");if(!renderer)return;
  reflectionMark.append(snapshot);
  let worker,ready=false,request=0,pendingPhase=null,initializedSrc="";
  try{worker=new Worker("/infinity-reflection-worker.js");}catch{return;}
  worker.onerror=()=>{ready=false;freezeReflection=null;worker.terminate();};
  worker.onmessage=event=>{
   if(event.data.type==="ready"){
    ready=true;
    if(pendingPhase!==null&&reflectionMark.hasAttribute("data-navigation-input")){
     worker.postMessage({type:"render",request,progress:pendingPhase});pendingPhase=null;
    }
    return;
   }
   const bitmap=event.data.bitmap;if(!bitmap)return;
   if(event.data.request!==request||!reflectionMark.hasAttribute("data-navigation-input")||reduceMotion.matches){bitmap.close();return;}
   snapshot.width=bitmap.width;snapshot.height=bitmap.height;renderer.transferFromImageBitmap(bitmap);
   reflectionMark.setAttribute("data-reflection-frozen","");
  };
  let assetGeneration=0;
  const initializeWorker=async()=>{
   const src=base.currentSrc+"|"+reflection.currentSrc;if(src===initializedSrc)return;
   const id=++assetGeneration;ready=false;
   try{
    const images=await Promise.all([createImageBitmap(base),createImageBitmap(reflection)]);
    if(id!==assetGeneration){images.forEach(image=>image.close());return;}
    initializedSrc=src;worker.postMessage({type:"init",base:images[0],reflection:images[1]},images);
   }catch{ready=false;}
  };
  if(window.requestIdleCallback) requestIdleCallback(initializeWorker,{timeout:1200});else setTimeout(initializeWorker,100);
  base.addEventListener("load",initializeWorker);reflection.addEventListener("load",initializeWorker);
  freezeReflection=()=>{
   if(reduceMotion.matches)return;
   const animation=layer.getAnimations().find(a=>a.animationName==="chrome-reflection-composited");
   const progress=animation?.effect.getComputedTiming().progress;if(progress==null)return;
   request++;pendingPhase=progress;
   if(ready){worker.postMessage({type:"render",request,progress});pendingPhase=null;}
  };
  cancelFrozenReflection=()=>{request++;pendingPhase=null;};
  if(reflectionMark.hasAttribute("data-navigation-input"))freezeReflection();
 }).catch(()=>{reflectionMark.classList.add("legacy-shine");layer.remove();});
}
function pauseReflectionForInput(){
 if(!reflectionMark)return;
 if(!reflectionMark.hasAttribute("data-navigation-input")){
  reflectionMark.setAttribute("data-navigation-input","");
  if(!document.body.matches(".case-view,.info-view,.work-view"))freezeReflection?.();
 }
 clearTimeout(reflectionTimer);
 reflectionTimer=setTimeout(()=>{
  cancelFrozenReflection?.();
  reflectionMark.removeAttribute("data-reflection-frozen");
  reflectionMark.removeAttribute("data-navigation-input");
 },1000);
}
for(const type of ["pointerover","pointerdown","focusin"]) document.addEventListener(type,event=>{
 if(event.target.closest(".site-header,.mobile-menu,.home-work-list,.care-hover-cover"))pauseReflectionForInput();
},{passive:true,capture:true});
let scrollFrame;
function updateScroll() {
  header.classList.toggle("is-scrolled", window.scrollY > 40);
  const max = progress.parentElement.hidden ? 0 : document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0) + ")";
  scrollFrame = undefined;
}
window.addEventListener("scroll", () => {
  if (scrollFrame === undefined) scrollFrame = requestAnimationFrame(updateScroll);
}, { passive: true });
window.addEventListener("resize", updateScroll, { passive: true });
updateScroll();

// Content routes preserve browser Back and return to the same page after contact.
let lastContentHash = "#top";
function routeView() {
  const hash = routeId();
  // Covers legacy hash URLs and browser history when styles are not ready.
  const styles=window.izzyPageStyles;
  if(hash!=="#top"&&styles&&!styles.ready){
    styles.ensure().then(()=>{if(routeId()===hash)routeView()})
      .catch(()=>{if(routeId()===hash)location.reload()});
    return;
  }
  document.dispatchEvent(new CustomEvent("contentroutewillchange", {detail:{id:hash}}));
  closeMenu(false, true);
  document.body.classList.toggle("contact-view", hash === "#contact");

  const casePage = [...document.querySelectorAll('.care-case')].find(page => '#'+page.id === hash);
  const isCare = Boolean(casePage);
  document.body.classList.toggle("case-view", isCare);
  document.body.classList.remove("care-preview-active","work-preview-all");
  document.querySelectorAll('.care-case').forEach(page => {if(page.hidden !== (page !== casePage)) page.hidden = page !== casePage;});
  const isWork = hash === "#world-originals" || hash === "#world-clients";
  const infoTitles = {"#contact":"Get in touch","#careers":"Careers","#what-we-do": "What we do", "#about-us": "About us", "#latest-news": "Latest news"};
  const infoPage = Object.hasOwn(infoTitles, hash) ? document.querySelector(hash) : null;
  lastContentHash = isWork || infoPage || isCare ? hash : "#top";
  document.body.classList.toggle("work-view", isWork);
  document.body.classList.toggle("info-view", Boolean(infoPage));
  document.querySelectorAll(".info-page").forEach(page => { if(page.hidden !== (page !== infoPage)) page.hidden = page !== infoPage; });
  let focusTarget;
  if (isCare) {
    document.title = hash === '#work-glow' ? 'Gloww Case Study: Beauty Marketplace & App Design | izzyLabs' : casePage.querySelector('h1').textContent + " — izzyLabs";
    focusTarget = casePage.querySelector('h1');
  } else if (isWork) {
    const world = hash === "#world-clients" ? "clients" : "originals";
    setWorld(world);
    // The shared navigation shell supplies an h2, but this is the page title here.
    const previousTitle = document.getElementById("work-title");
    if (previousTitle.tagName !== "H1") {
      const heading = document.createElement("h1");
      heading.id = previousTitle.id;
      previousTitle.replaceWith(heading);
    }
    focusTarget = document.getElementById("work-title");
    focusTarget.textContent = world === "clients" ? "Client work." : "Our ventures.";
    document.title = (world === "clients" ? "Client work" : "Our ventures") + " — izzyLabs";
  } else if (infoPage) {
    document.title = infoTitles[hash] + " — izzyLabs";
    focusTarget = infoPage.querySelector("h1");
  } else {
    document.title = "izzyLabs | We build Future";
    focusTarget = document.querySelector("#top");
  }
  // One synchronous reset, including any in-flight Lenis scroll. No stale RAF scroll.
  if (typeof window.izzyResetRouteScroll === "function") window.izzyResetRouteScroll();
  else if (window.scrollY) window.scrollTo({left:0, top:0, behavior:"instant"});
  if (focusTarget) {
    if (!focusTarget.hasAttribute("tabindex")) focusTarget.setAttribute("tabindex", "-1");
    focusTarget.focus({preventScroll:true});
  }
  if (scrollFrame === undefined) scrollFrame = requestAnimationFrame(updateScroll);
  document.dispatchEvent(new Event("contentroutechange"));
}
document.querySelector(".wordmark").addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (projectDialog.open) projectDialog.close();
  if (enquiryDialog.open) enquiryDialog.close();
  navigatePage("#top");
});
window.addEventListener("hashchange", () => {
  if (["#contact","#careers","#work-amit"].includes(location.hash)) {location.replace(pagePaths[location.hash]);return;}
  if (pagePaths[location.hash]) {history.replaceState(null,"",pagePaths[location.hash]);routeView();}
});
routeView();

document.querySelectorAll("[data-home-project]").forEach(button => button.addEventListener("click", event => {
  if (button.tagName === "A" && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
  event.preventDefault();
  openProject(button.dataset.homeProject);
}));

// Ten live world clocks, rotating every five seconds. Intl handles DST.
const clock = document.querySelector("#live-clock");
const clockCities = [
  ["NYC", "New York", "America/New_York"],
  ["YYZ", "Toronto", "America/Toronto"],
  ["LON", "London", "Europe/London"],
  ["SYD", "Sydney", "Australia/Sydney"],
  ["TYO", "Tokyo", "Asia/Tokyo"],
  ["PEK", "Beijing", "Asia/Shanghai"],
  ["KTM", "Kathmandu", "Asia/Kathmandu"],
  ["DEL", "Delhi", "Asia/Kolkata"],
  ["SFO", "San Francisco", "America/Los_Angeles"],
  ["DXB", "Dubai", "Asia/Dubai"]
].map(([code, name, timeZone]) => ({code, name, formatter: new Intl.DateTimeFormat("en-GB", {timeZone, hour: "numeric", minute: "2-digit", hour12: true})}));
const clockStart = Date.now();
const clockText = clock.querySelector(".clock-text");
const clockTrack = clock.querySelector(".clock-track");
const clockLines = clockTrack.querySelectorAll(".clock-line");
let visibleCity = -1, clockFrame = 0, clockReset = 0;
function setClockText(text, animate) {
  cancelAnimationFrame(clockFrame);
  clearTimeout(clockReset);
  clockTrack.classList.remove("is-rolling");
  if (!animate) {
    clockLines[0].textContent = text;
    clockLines[1].textContent = "";
    return;
  }
  clockLines[1].textContent = text;
  // Establish the start frame before translating the two rows upward together.
  clockFrame = requestAnimationFrame(() => {
    clockFrame = requestAnimationFrame(() => {
      clockTrack.classList.add("is-rolling");
      clockReset = setTimeout(() => {
        clockLines[0].textContent = text;
        clockLines[1].textContent = "";
        clockTrack.classList.remove("is-rolling");
      }, 650);
    });
  });
}
function updateClock(instant = false) {
  const now = new Date();
  const index = Math.floor(Math.max(0, now.getTime() - clockStart) / 5000) % clockCities.length;
  const city = clockCities[index];
  const time = city.formatter.format(now).toUpperCase();
  const text = city.code + " " + time;
  clock.dateTime = now.toISOString();
  const spokenTime = city.name + ": " + time;
  if (clockText && clockText.textContent !== spokenTime) clockText.textContent = spokenTime;
  clock.title = "Local time in " + city.name;
  if (index !== visibleCity || instant) {
    setClockText(text, visibleCity !== -1 && !instant && !document.hidden && !reduceMotion.matches);
    visibleCity = index;
  } else if (!clockTrack.classList.contains("is-rolling")) {
    clockLines[0].textContent = text;
  }
}
updateClock(true);
setInterval(updateClock, 1000);
document.addEventListener("visibilitychange", () => updateClock(true));
reduceMotion.addEventListener("change", () => updateClock(true));


const themeButton = document.querySelector(".theme-toggle");
// Older route documents include a text glyph inside the CSS-drawn icon.
themeButton.querySelector("span").replaceChildren();
let darkMenu = true;
let lightCare = false;
// Every fresh visit starts dark; light mode is an explicit menu-toggle choice.
try { lightCare = localStorage.getItem("izzylabs-care-theme") === "light"; } catch {}
function applyMenuTheme() {
 document.body.classList.toggle("menu-dark", darkMenu);
 document.body.classList.toggle("care-light", lightCare);
 const care = (document.body.classList.contains("case-view") || document.body.classList.contains("info-view")) && !document.body.classList.contains("menu-open");
 const light = care ? lightCare : !darkMenu;
 themeButton.setAttribute("aria-pressed", String(light));
 themeButton.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
}
applyMenuTheme();
themeButton.addEventListener("click", () => {
 const care = (document.body.classList.contains("case-view") || document.body.classList.contains("info-view")) && !document.body.classList.contains("menu-open");
 if(care) lightCare = !lightCare; else darkMenu = !darkMenu;
 applyMenuTheme();
 try {localStorage.setItem(care ? "izzylabs-care-theme" : "izzylabs-menu-theme",care ? (lightCare?"light":"dark") : (darkMenu?"dark":"light"));}catch{}
});
document.addEventListener("contentroutechange",applyMenuTheme);
new MutationObserver(() => {
 const care = (document.body.classList.contains("case-view") || document.body.classList.contains("info-view")) && !document.body.classList.contains("menu-open");
 const light = care ? lightCare : !darkMenu;
 themeButton.setAttribute("aria-label",light ? "Switch to dark mode" : "Switch to light mode");
 themeButton.setAttribute("aria-pressed",String(light));
}).observe(document.body,{attributes:true,attributeFilter:["class"]});

// High-resolution stellar field with sharp cores, restrained chromatic haloes and rays.
const sky=document.querySelector("#cosmos"),ctx=sky.getContext("2d");
const meteorLayer=document.createElement("div");
meteorLayer.id="cosmos-meteors";meteorLayer.setAttribute("aria-hidden","true");
let sw=0,sh=0,pixelRatio=1,meteorTimer=0,nextMeteor=performance.now()+1800;
const meteors=new Set();
function clearMeteors(){for(const meteor of meteors){meteor.getAnimations().forEach(a=>a.cancel());meteor.remove();}meteors.clear();}

function drawCosmos(){
 const width=sky.clientWidth,height=sky.clientHeight,ratio=Math.min(devicePixelRatio||1,3);
 if(!width||!height||(sw===width&&sh===height&&pixelRatio===ratio))return;
 sw=width;sh=height;pixelRatio=ratio;
 clearMeteors();
 sky.width=Math.round(sw*pixelRatio);sky.height=Math.round(sh*pixelRatio);
 const c=ctx;c.setTransform(pixelRatio,0,0,pixelRatio,0,0);c.fillStyle="#000";c.fillRect(0,0,sw,sh);
 let seed=91421;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 const palette=["169,204,255","255,211,151","245,248,255","255,166,126"];
 const dot=(x,y,r,colour,alpha)=>{c.fillStyle=`rgba(${colour},${alpha})`;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 for(let i=0;i<Math.min(3600,sw*sh/430);i++){
  const x=random()*sw,y=random()*sh,b=random(),colour=palette[Math.floor(random()*palette.length)];
  dot(x,y,.22+b*.36,colour,.25+b*.7);
 }
 const foreground=Math.max(12,Math.min(34,Math.round(sw*sh/55000)));
 for(let i=0;i<foreground;i++){
  const x=random()*sw,y=random()*sh,b=.5+random()*.5,colour=palette[Math.floor(random()*palette.length)],radius=5+b*6;
  const glow=c.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,`rgba(${colour},.65)`);glow.addColorStop(.15,`rgba(${colour},.25)`);glow.addColorStop(.42,`rgba(${colour},.065)`);glow.addColorStop(1,`rgba(${colour},0)`);
  c.fillStyle=glow;c.fillRect(x-radius,y-radius,radius*2,radius*2);
  // Thin diffraction rays provide sharp light rather than unfocused discs.
  for(const angle of [0,Math.PI/2,Math.PI/4,Math.PI*3/4]){
   const len=(angle>Math.PI/2?5:9)*b,dx=Math.cos(angle)*len,dy=Math.sin(angle)*len;
   const ray=c.createLinearGradient(x-dx,y-dy,x+dx,y+dy);
   ray.addColorStop(0,`rgba(${colour},0)`);ray.addColorStop(.5,`rgba(${colour},${.55*b})`);ray.addColorStop(1,`rgba(${colour},0)`);
   c.strokeStyle=ray;c.lineWidth=.55;c.beginPath();c.moveTo(x-dx,y-dy);c.lineTo(x+dx,y+dy);c.stroke();
  }
  dot(x,y,.8+b*.5,"255,255,255",.98);
 }
}
function spawnMeteor(){
 // Draw the identical trail and head once, then move the small texture using
 // a compositor animation instead of copying the full-resolution sky each frame.
 const len=Math.min(240,sw*.22),dx=len*.85,dy=len*.5,margin=8;
 const sprite=document.createElement("canvas");
 const width=Math.ceil(dx+2*margin),height=Math.ceil(dy+2*margin);
 sprite.width=Math.ceil(width*pixelRatio);sprite.height=Math.ceil(height*pixelRatio);
 sprite.style.width=width+"px";sprite.style.height=height+"px";
 const c=sprite.getContext("2d");
 c.scale(pixelRatio,pixelRatio);
 const x=dx+margin,y=dy+margin;
 const trail=c.createLinearGradient(margin,margin,x,y);
 trail.addColorStop(0,"rgba(110,164,255,0)");trail.addColorStop(.7,"rgba(164,205,255,.5)");trail.addColorStop(1,"#fff");
 c.strokeStyle=trail;c.lineCap="round";c.lineWidth=1.5;c.beginPath();c.moveTo(margin,margin);c.lineTo(x,y);c.stroke();
 const head=c.createRadialGradient(x,y,0,x,y,7);head.addColorStop(0,"#fff");head.addColorStop(.2,"rgba(192,222,255,.85)");head.addColorStop(1,"rgba(130,187,255,0)");
 c.fillStyle=head;c.fillRect(x-7,y-7,14,14);c.fillStyle="#fff";c.beginPath();c.arc(x,y,1.25,0,Math.PI*2);c.fill();
 const startX=Math.random()*.7*sw-x,startY=(.02+Math.random()*.3)*sh-y;
 const frame=(offset,opacity)=>({offset,opacity,transform:"translate3d("+(startX+offset*.4*sw)+"px,"+(startY+offset*.42*sh)+"px,0)"});
 meteorLayer.append(sprite);meteors.add(sprite);
 const animation=sprite.animate([frame(0,0),frame(.125,1),frame(.8,1),frame(1,0)],{duration:1500+Math.random()*500,easing:"linear"});
 animation.finished.catch(()=>{}).finally(()=>{meteors.delete(sprite);sprite.remove();});
}
function scheduleMeteor(){
 clearTimeout(meteorTimer);
 if(reduceMotion.matches||document.hidden)return;
 const active=skyVisible&&sw&&sh&&(!document.body.classList.contains("menu-open")||document.body.classList.contains("menu-dark"));
 const now=performance.now();
 if(active&&now>=nextMeteor){spawnMeteor();nextMeteor=now+4500+Math.random()*3500;}
 meteorTimer=setTimeout(scheduleMeteor,active?Math.max(50,nextMeteor-performance.now()):250);
}
let skyVisible=true,skyDrawFrame=0;
function queueSkyDraw(){if(!skyDrawFrame)skyDrawFrame=requestAnimationFrame(()=>{skyDrawFrame=0;drawCosmos();});}
const skyObserver=new IntersectionObserver(entries=>{skyVisible=entries.at(-1).isIntersecting;if(skyVisible)queueSkyDraw();},{threshold:0});
skyObserver.observe(sky);
function placeSky(){
 const care=document.body.classList.contains("case-view");
 const info=document.body.classList.contains("info-view");
 const menu=document.body.classList.contains("menu-open");
 const parent=document.querySelector(menu?".mobile-menu":care?".care-case:not([hidden]) .care-footer-sky":info?".info-page:not([hidden]) .care-footer-sky":".minimal-home");
 if(!parent)return;
 if(sky.parentElement!==parent||meteorLayer.parentElement!==parent){
  parent.prepend(sky,meteorLayer);
  // Reparenting between two visible surfaces need not trigger an intersection change.
  skyVisible=menu||(!care&&!info);
  skyObserver.unobserve(sky);skyObserver.observe(sky);
 }
 if((menu||(!care&&!info))&&(!sw||!sh||sky.parentElement!==parent))queueSkyDraw();
}
placeSky();
let skyMenuOpen=document.body.classList.contains("menu-open");
new MutationObserver(()=>{
 const open=document.body.classList.contains("menu-open");
 if(open!==skyMenuOpen){skyMenuOpen=open;placeSky();}
}).observe(document.body,{attributes:true,attributeFilter:["class"]});
let skyResize;window.addEventListener("resize",()=>{clearTimeout(skyResize);skyResize=setTimeout(drawCosmos,100);});
scheduleMeteor();
reduceMotion.addEventListener("change",()=>{clearMeteors();queueSkyDraw();scheduleMeteor();});
document.addEventListener("visibilitychange",()=>{if(document.hidden)clearMeteors();scheduleMeteor();});

document.addEventListener("contentroutechange", () => {
  placeSky();
});
