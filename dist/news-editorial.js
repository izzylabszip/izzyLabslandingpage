// Only the public, already-published articles are in the filter.
(()=>{const bind=()=>{
 const archive=document.querySelector('.editorial-news');
 if(!archive||archive.dataset.ready)return; archive.dataset.ready='true';
 const buttons=[...archive.querySelectorAll('[data-filter]')],stories=[...archive.querySelectorAll('.story')];
 const status=archive.querySelector('[role=status]');
 const empty=document.createElement('p');empty.className='no-stories';empty.textContent='No articles in this category yet.';empty.hidden=true;archive.querySelector('.stories').append(empty);
 buttons.forEach(button=>button.addEventListener('click',()=>{
  const active=button.getAttribute('aria-pressed')!=='true';
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button&&active)));
  let count=0;
  stories.forEach(story=>{story.hidden=active&&!story.dataset.tags.split(' ').includes(button.dataset.filter);if(!story.hidden)count++;});
  empty.hidden=count!==0;status.textContent=count+' articles';
  document.dispatchEvent(new Event('izzylabs:layoutchange'));
 }));
};bind();document.addEventListener('contentroutechange',bind);})();
