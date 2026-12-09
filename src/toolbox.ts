import './toolbox.css';
import projects from './projects.json';
import {esc} from './render';
export const TOOLS = [
 {id:'palette',name:'Palette playground',category:'Design',description:'Edit colors, make gradients, copy CSS, and export a wallpaper.',project:'Personal design system',source:'https://github.com/rlawoals0529/agent-skills/tree/main/skills/rlawoals-personal-design-rubric/references'},
 {id:'mouse',name:'Mouse setup calculator',category:'Gaming',description:'Convert sensitivity between games and compare physical turn distance.',project:'Atlas',source:'https://github.com/rlawoals0529/atlas'},
 {id:'image',name:'Image quick tools',category:'Images',description:'Resize, center-crop, and convert PNG, JPEG, and WebP images.',project:'Astralys-inspired workflow',source:'https://github.com/rlawoals0529/Astralys'},
 {id:'text',name:'Text inspector',category:'Text',description:'Read Base64, JSON, timestamps, URL escapes, and hex text.',project:'decoder',source:'https://github.com/rlawoals0529/decoder'},
 {id:'screenshot',name:'Screenshot presenter',category:'Design',description:'Frame a screenshot with padding, rounded corners, and a background.',project:'Portfolio tools',source:'https://github.com/rlawoals0529/rlawoals0529.github.io/tree/main/src/tools'},
 {id:'diff',name:'Text comparison',category:'Text',description:'See added and removed lines between two versions of text.',project:'Portfolio tools',source:'https://github.com/rlawoals0529/rlawoals0529.github.io/tree/main/src/tools'},
 {id:'file',name:'File inspector',category:'Files',description:'Read file details, identify common file headers, and calculate a fingerprint.',project:'Portfolio tools',source:'https://github.com/rlawoals0529/rlawoals0529.github.io/tree/main/src/tools'},
];
const known=(id:string)=>TOOLS.some(t=>t.id===id);
const read=(key:string):string[]=>{try{const v:unknown=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(v)?v.filter((id):id is string=>typeof id==='string'&&known(id)).slice(0,7):[];}catch{return[];}};
const save=(key:string,v:string[])=>{try{localStorage.setItem(key,JSON.stringify(v));}catch{/* preferences remain usable for this visit */}};
const toolURL=(id:string)=>{const u=new URL(location.pathname,location.origin);u.searchParams.set('tool',id);u.hash='toolbox';return u.pathname+u.search+u.hash;};
const host=document.getElementById('toolbox');
if(host) {
 const root=host;
 root.innerHTML='<div class="section-head"><div><p class="eyebrow">Small tools, ready to use</p><h2 id="toolbox-title">The toolbox</h2></div><p>Use these here, or save a direct link. Files and text are processed in your browser.</p></div><div class="toolbox-toolbar"><label class="toolbox-search">Find a tool<input type="search" id="tool-search" placeholder="Try images, colors, JSON…" autocomplete="off"></label><button type="button" id="tool-favorites" aria-pressed="false">Favorites</button><button type="button" id="tool-clear-recent">Clear recent</button></div><div class="toolbox-recent" aria-label="Recently used tools"></div><p class="toolbox-message" role="status"></p><div class="toolbox-catalog"></div><section class="tool-workspace" hidden aria-labelledby="active-tool-title"><div class="tool-workspace-head"><div><p class="eyebrow" id="active-tool-category"></p><h3 id="active-tool-title" tabindex="-1"></h3></div><div class="tool-actions"><button type="button" id="tool-link">Copy tool link</button><button type="button" id="tool-close">Close tool</button></div></div><p class="tool-source"></p><div class="tool-mount"></div></section>';
 let favorites=read('portfolio:tool-favorites'),recent=read('portfolio:tool-recent'),favoritesOnly=false,current='',cleanup:(()=>void)|undefined,loadVersion=0;
 const get=<T extends Element>(selector:string)=>root.querySelector<T>(selector)!;
 const message=(text:string)=>{get('.toolbox-message').textContent=text;};
 function catalog() {
   const query=get<HTMLInputElement>('#tool-search').value.trim().toLowerCase();
   const visible=TOOLS.filter(t=>(!favoritesOnly||favorites.includes(t.id))&&[t.name,t.description,t.category,t.project].join(' ').toLowerCase().includes(query));
   get('.toolbox-catalog').innerHTML=visible.map((t,i)=>'<article class="tool-tile"><p class="eyebrow">'+esc(t.category)+' / '+String(i+1).padStart(2,'0')+'</p><h3><a href="'+toolURL(t.id)+'" data-open="'+t.id+'">'+esc(t.name)+'</a></h3><p>'+esc(t.description)+'</p><div class="tool-tile-actions"><a href="'+toolURL(t.id)+'" data-open="'+t.id+'">Open tool <span aria-hidden="true">↗</span></a><button type="button" data-favorite="'+t.id+'" aria-label="'+(favorites.includes(t.id)?'Unpin ':'Pin ')+esc(t.name)+'" aria-pressed="'+favorites.includes(t.id)+'">'+(favorites.includes(t.id)?'Pinned':'Pin')+'</button></div></article>').join('');
   if(!visible.length)get('.toolbox-catalog').innerHTML='<p class="tool-empty">'+(favoritesOnly?'No favorites match. Pin a tool or switch back to all tools.':'No tools match. Try a shorter search.')+'</p>';
   get('.toolbox-recent').innerHTML=recent.length?'<span>Recent</span>'+recent.map(id=>'<a href="'+toolURL(id)+'" data-open="'+id+'">'+esc(TOOLS.find(t=>t.id===id)!.name)+'</a>').join(''):'<span>Tools you open will appear here. Only tool names are remembered.</span>';
   get<HTMLButtonElement>('#tool-clear-recent').disabled=!recent.length;
 }
 async function open(id:string,historyMode:'push'|'none'='push',focus=true) {
   const tool=TOOLS.find(t=>t.id===id);if(!tool){message('That tool link is not recognized. Choose a tool below.');return;}
   const version=++loadVersion;cleanup?.();cleanup=undefined;current=id;
   const workspace=get<HTMLElement>('.tool-workspace');workspace.hidden=false;
   get('#active-tool-title').textContent=tool.name;get('#active-tool-category').textContent=tool.category;
   get('.tool-source').innerHTML='Built from: <a href="'+tool.source+'">'+esc(tool.project)+' ↗</a>. <a href="https://github.com/rlawoals0529/rlawoals0529.github.io/tree/main/src/tools">This tool’s code ↗</a>';
   const mount=get<HTMLElement>('.tool-mount');mount.textContent='Loading tool…';
   if(historyMode==='push')history.pushState(null,'',toolURL(id));
   recent=[id,...recent.filter(item=>item!==id)].slice(0,5);save('portfolio:tool-recent',recent);catalog();
   try{const {mounts}=await import('./tools/views');if(version!==loadVersion)return;const handler=mounts[id];if(!handler)throw new Error('Tool is unavailable.');const dispose=handler(mount);cleanup=typeof dispose==='function'?dispose:undefined;
     if(focus){get<HTMLElement>('#active-tool-title').focus({preventScroll:true});workspace.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
   }catch(e){if(version===loadVersion)mount.textContent=(e as Error).message+' Close and reopen the tool to retry.';}
 }
 root.addEventListener('click',event=>{
   const target=event.target as HTMLElement;
   const link=target.closest<HTMLAnchorElement>('[data-open]');
   if(link && !(event as MouseEvent).ctrlKey && !(event as MouseEvent).metaKey){event.preventDefault();void open(link.dataset.open!);return;}
   const pin=target.closest<HTMLButtonElement>('[data-favorite]');
   if(pin){const id=pin.dataset.favorite!;favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];save('portfolio:tool-favorites',favorites);catalog();root.querySelector<HTMLButtonElement>('[data-favorite="'+id+'"]')?.focus({preventScroll:true});}
 });
 get<HTMLInputElement>('#tool-search').addEventListener('input',catalog);
 get<HTMLButtonElement>('#tool-favorites').addEventListener('click',()=>{favoritesOnly=!favoritesOnly;get('#tool-favorites').setAttribute('aria-pressed',String(favoritesOnly));catalog();});
 get('#tool-clear-recent').addEventListener('click',()=>{recent=[];save('portfolio:tool-recent',recent);catalog();message('Recently used tools cleared.');});
 const close=()=>{loadVersion++;cleanup?.();cleanup=undefined;current='';get<HTMLElement>('.tool-workspace').hidden=true;get('.tool-mount').textContent='';};
 get('#tool-close').addEventListener('click',()=>{close();const u=new URL(location.href);u.searchParams.delete('tool');u.hash='toolbox';history.pushState(null,'',u);get<HTMLInputElement>('#tool-search').focus({preventScroll:true});});
 get('#tool-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(new URL(toolURL(current),location.origin).href);message('Tool link copied. Your input is not included.');}catch{message('Copy this link: '+new URL(toolURL(current),location.origin).href);}});
 window.addEventListener('popstate',()=>{const id=new URL(location.href).searchParams.get('tool');if(id)void open(id,'none',false);else close();});
 document.addEventListener('open-portfolio-tool',event=>{const id=(event as CustomEvent<string>).detail;if(known(id))void open(id);});
 catalog();const initial=new URL(location.href).searchParams.get('tool');if(initial)void open(initial,'none',false);
}

// One keyboard-searchable index for both projects and tools. Search text is never persisted.
const dialog=document.createElement('dialog');dialog.id='site-search-dialog';dialog.setAttribute('aria-labelledby','site-search-title');
dialog.innerHTML='<div class="site-search-head"><h2 id="site-search-title">Find a project or tool</h2><button type="button" class="site-search-close" aria-label="Close search">Close</button></div><label class="sr-only" for="site-search-input">Search everything</label><input id="site-search-input" type="search" placeholder="Search tools and projects…" autocomplete="off"><p class="search-count" role="status"></p><ul class="site-search-results"></ul><p class="tool-note">Arrow keys move through results. Enter opens one. Escape closes search.</p>';
document.body.append(dialog);
const search=dialog.querySelector<HTMLInputElement>('input')!,results=dialog.querySelector<HTMLUListElement>('ul')!;
const searchable=[...TOOLS.map(t=>({name:t.name,description:t.description,kind:'Tool',url:toolURL(t.id),id:t.id})),...(projects as {name:string;description:string;demo:string|null;repo:string}[]).filter(p=>!['homeward','arc-agi-3-agent'].includes(p.name.toLowerCase())).map(p=>({name:p.name,description:p.description??'',kind:'Project',url:p.demo??p.repo,id:''}))];
function searchAll(){const query=search.value.trim().toLowerCase(),matches=searchable.filter(x=>(x.name+' '+x.description+' '+x.kind).toLowerCase().includes(query));results.innerHTML=matches.slice(0,16).map(x=>'<li><a href="'+esc(x.url)+'"'+(x.id?' data-search-tool="'+x.id+'"':'')+'><span class="search-result-kind">'+x.kind+'</span><strong>'+esc(x.name)+'</strong><span>'+esc(x.description)+'</span></a></li>').join('');dialog.querySelector('.search-count')!.textContent=matches.length?matches.length+' matches'+(matches.length>16?' · showing the first 16; type to narrow results':''):'No matches. Try a different word.';}
let previousFocus:HTMLElement|null=null;
function openSearch(){if(dialog.open)return;previousFocus=document.activeElement as HTMLElement;search.value='';searchAll();dialog.showModal();search.focus();}
document.getElementById('site-search-open')?.addEventListener('click',openSearch);
document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}});
search.addEventListener('input',searchAll);
dialog.querySelector('button')!.addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>previousFocus?.focus({preventScroll:true}));
results.addEventListener('click',event=>{const a=(event.target as HTMLElement).closest<HTMLAnchorElement>('a');if(!a)return;if(a.dataset.searchTool){event.preventDefault();dialog.close();document.dispatchEvent(new CustomEvent('open-portfolio-tool',{detail:a.dataset.searchTool}));}else dialog.close();});
dialog.addEventListener('keydown',event=>{
 const links=[...results.querySelectorAll<HTMLAnchorElement>('a')],index=links.indexOf(document.activeElement as HTMLAnchorElement);
 if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const next=event.key==='ArrowDown'?Math.min(index+1,links.length-1):Math.max(index-1,0);links[next]?.focus();}
 if(event.key==='Enter'&&event.target===search){event.preventDefault();links[0]?.click();}
});
