import {test,expect,type Download} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {probeContrast,describeFailures} from './contrast-probe';
import themes from '../src/theme/palettes.json' with {type:'json'};
async function pngSize(download:Download) {
 const stream=await download.createReadStream();expect(stream).toBeTruthy();
 const chunks:Buffer[]=[];for await(const chunk of stream!)chunks.push(Buffer.from(chunk));
 const bytes=Buffer.concat(chunks);expect(bytes.subarray(1,4).toString()).toBe('PNG');
 return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
}
async function tool(page:import('@playwright/test').Page,id:string){await page.goto('/?tool='+id+'#toolbox');await expect(page.locator('.tool-mount .tool-status')).toHaveCount(1);}
test('tools have direct links, favorites, recent tools, and combined search',async({page})=>{
 await page.goto('/');await expect(page.locator('.tool-tile')).toHaveCount(6);
 await page.getByRole('button',{name:'Pin Palette playground',exact:true}).click();
 await page.reload();await expect(page.getByRole('button',{name:'Unpin Palette playground',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('Control+k');const dialog=page.getByRole('dialog',{name:'Find a project or tool'});
 await expect(dialog).toBeVisible();await dialog.getByRole('searchbox').fill('Palette');
 await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
 await expect(page.locator('#active-tool-title')).toHaveText('Palette playground');await expect(page).toHaveURL(/\/tools\/palette\//);
 await page.reload();await expect(page.locator('#active-tool-title')).toHaveText('Palette playground');
 await expect(page.locator('.toolbox-recent')).toContainText('Palette playground');
 await page.getByRole('button',{name:'Close tool',exact:true}).click();await expect(page.locator('.tool-workspace')).toBeHidden();
 await page.getByRole('button',{name:'Clear recent',exact:true}).click();await expect(page.locator('.toolbox-recent')).not.toContainText('Palette playground');
});
test('palette controls export actual PNG files and valid CSS',async({page})=>{
 await tool(page,'palette');
 const mount=page.locator('.tool-mount');await mount.locator('[name="angle"]').evaluate(el=>{(el as HTMLInputElement).value='90';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(mount.locator('.tool-code')).toContainText('linear-gradient(90deg');
 await mount.getByRole('button',{name:'Add color',exact:true}).click();await expect(mount.locator('.tool-color-stops input[type=color]')).toHaveCount(5);
 await mount.getByRole('button',{name:'Remove last color',exact:true}).click();await expect(mount.locator('.tool-color-stops input[type=color]')).toHaveCount(4);
 const download=page.waitForEvent('download');await mount.getByRole('button',{name:'Download wallpaper',exact:true}).click();const file=await download;expect(file.suggestedFilename()).toBe('palette-wallpaper.png');expect(await pngSize(file)).toEqual({width:1920,height:1080});
});
test('mouse conversion handles DPI changes, swapping, reset, and invalid input',async({page})=>{
 await tool(page,'mouse');const m=page.locator('.tool-mount');
 await expect(m.locator('.tool-result')).toContainText('0.3143');
 await m.locator('[name="target-dpi"]').fill('1600');await expect(m.locator('.tool-result')).toContainText('0.1571');
 await m.getByRole('button',{name:'Swap games',exact:true}).click();await expect(m.locator('.tool-result')).toContainText('1.0000');
 await m.getByRole('button',{name:'Reset',exact:true}).click();await m.locator('[name="dpi"]').fill('0');await expect(m.locator('.tool-status')).toHaveAttribute('data-error','true');
});
test('text inspector offers real examples, safe literal output, and downloads',async({page})=>{
 await tool(page,'text');const m=page.locator('.tool-mount');
 await m.locator('[name="example"]').selectOption('1');await m.getByRole('button',{name:'Load example',exact:true}).click();await expect(m.locator('.tool-result')).toHaveText('Café ☕');
 await m.locator('[name="mode"]').selectOption('json');await m.locator('[name="input"]').fill('{"value":"<img src=x onerror=alert(1)>"}');
 await expect(m.locator('.tool-result')).toContainText('<img');await expect(m.locator('.tool-result img')).toHaveCount(0);
 const download=page.waitForEvent('download');await m.getByRole('button',{name:'Download text',exact:true}).click();expect((await download).suggestedFilename()).toBe('decoded-text.txt');
 await m.getByRole('button',{name:'Clear',exact:true}).click();await expect(m.locator('[name="input"]')).toHaveValue('');
});
test('comparison labels changes and validates limits',async({page})=>{
 await tool(page,'diff');const m=page.locator('.tool-mount');
 await m.locator('[name="before"]').fill('one\ntwo');await m.locator('[name="after"]').fill('one\nthree');
 await m.getByRole('button',{name:'Compare',exact:true}).click();await expect(m.locator('.diff-added')).toContainText('three');await expect(m.locator('.diff-removed')).toContainText('two');
 await m.locator('[name="after"]').fill('x\n'.repeat(2001));await m.getByRole('button',{name:'Compare',exact:true}).click();await expect(m.locator('.tool-status')).toContainText('2,000 lines');
});
test('file inspector reads a real file and computes its SHA-256 locally',async({page})=>{
 await tool(page,'file');const m=page.locator('.tool-mount');
 await m.locator('input[type=file]').setInputFiles({name:'hello.txt',mimeType:'text/plain',buffer:Buffer.from('hello')});
 await expect(m.locator('.tool-result')).toContainText('hello.txt');
 await m.getByRole('button',{name:'Calculate SHA-256',exact:true}).click();
 await expect(m.locator('.tool-result')).toContainText('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
});
for(const id of ['image','screenshot'])test(id+' processes a sample and exports a real file',async({page})=>{
 await tool(page,id);const m=page.locator('.tool-mount');await m.getByRole('button',{name:'Try sample image',exact:true}).click();
 await expect(m.locator('.image-dimensions')).toContainText('960 × 600 original');
 if(id==='image'){await m.locator('[name="crop"]').selectOption('square');await expect(m.locator('.image-dimensions')).toContainText('600 × 600 output');}
 else {await m.locator('[name="padding"]').fill('32');await expect(m.locator('.image-dimensions')).toContainText('1024 × 664 output');}
 const download=page.waitForEvent('download');await m.getByRole('button',{name:'Download image',exact:true}).click();const file=await download;expect(file.suggestedFilename()).toMatch(/\.png$/);expect(await pngSize(file)).toEqual(id==='image'?{width:600,height:600}:{width:1024,height:664});
 await m.locator('[name="width"]').fill('0');await expect(m.getByRole('button',{name:'Download image',exact:true})).toBeDisabled();
});
test('image admission rejects unsupported input and recovers with the sample',async({page})=>{
 await tool(page,'image');const m=page.locator('.tool-mount');await m.locator('input[type=file]').setInputFiles({name:'not-an-image.png',mimeType:'image/png',buffer:Buffer.from('hello')});
 await expect(m.locator('.tool-status')).toHaveAttribute('data-error','true');
 await m.getByRole('button',{name:'Try sample image',exact:true}).click();await expect(m.getByRole('button',{name:'Download image',exact:true})).toBeEnabled();
});
test('more decoder examples work in the inline project preview',async({page})=>{
 await page.goto('/');const preview=page.locator('[data-preview="decoder"]');await preview.locator('summary').click();
 await preview.locator('[data-field="example"]').selectOption('unicode');await preview.getByRole('button',{name:'Load example',exact:true}).click();await expect(preview.locator('[data-result]')).toHaveText('Café ☕');
 await preview.locator('[data-field="example"]').selectOption('nested');await preview.getByRole('button',{name:'Load example',exact:true}).click();await expect(preview.locator('[data-result]')).toContainText('"Lapis Zenith"');
});
test('preferences tolerate blocked storage and inputs do not trigger network calls',async({page})=>{
 await page.addInitScript(()=>{Storage.prototype.getItem=()=>{throw new Error('blocked');};Storage.prototype.setItem=()=>{throw new Error('blocked');};});
 const sent:string[]=[];page.on('request',r=>{if(r.method()!=='GET'||!r.url().startsWith('http://127.0.0.1:'))sent.push(r.url());});
 await tool(page,'text');await page.locator('.tool-mount [name="input"]').fill('cHJpdmF0ZSBzYW1wbGU=');await expect(page.locator('.tool-mount .tool-result')).toHaveText('private sample');
 await page.getByRole('button',{name:'Pin Text inspector',exact:true}).click();expect(sent).toEqual([]);
});
for(const id of ['palette','mouse','image','text','screenshot','diff','file'])test(id+' fits small screens and retains contrast in every theme',async({page})=>{
 await tool(page,id);
 for(const width of [1440,1024,768,390]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.setViewportSize({width:1280,height:900});const probe=await probeContrast(page,themes);
 expect(probe.distinctPalettes).toBe(themes.length);expect(probe.failures,describeFailures(probe.failures)).toEqual([]);
});

test('collapsed project previews share a height and aligned disclosure rows',async({page})=>{
 await page.goto('/');await page.setViewportSize({width:1440,height:900});
 const cards=page.locator('.preview-card'),summaries=page.locator('.project-preview summary');
 const a=await cards.nth(0).boundingBox(),b=await cards.nth(1).boundingBox();
 expect(Math.abs(a!.height-b!.height)).toBeLessThanOrEqual(1);
 const sa=await summaries.nth(0).boundingBox(),sb=await summaries.nth(1).boundingBox();
 expect(Math.abs(sa!.y-sb!.y)).toBeLessThanOrEqual(1);
 await summaries.nth(1).click();await expect(page.locator('[data-preview="decoder"] [data-result]')).toBeVisible();
});

test('palette contrast explains failures and suggests readable text',async({page})=>{
 await tool(page,'palette');const m=page.locator('.tool-mount');
 await m.locator('[name="contrast-fg"]').evaluate(el=>{(el as HTMLInputElement).value='#162e75';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(m.locator('.contrast-result')).toContainText('1.00:1');
 await m.getByRole('button',{name:'Suggest readable text',exact:true}).click();
 await expect(m.locator('.contrast-result')).toContainText('Passes AA for normal text');
});
test('image slider supports keyboard changes and hands edited pixels to the presenter',async({page})=>{
 await tool(page,'image');const m=page.locator('.tool-mount');
 await m.getByRole('button',{name:'Try sample image',exact:true}).click();await m.locator('[name="crop"]').selectOption('square');
 await m.locator('[name="comparison-view"]').selectOption('overlay');
 const range=m.locator('[name="comparison-position"]');await range.focus();await range.press('ArrowRight');
 await expect(m.locator('.comparison-position')).toHaveText('51%');
 await expect(m.locator('.image-comparison')).toHaveAttribute('data-layout','overlay');
 await m.getByRole('button',{name:'Frame this image',exact:true}).click();
 await expect(page.locator('#active-tool-title')).toHaveText('Screenshot presenter');
 await expect(page.locator('.tool-mount .image-dimensions')).toContainText('600 × 600 original');
});
test('large comparisons run separately, invalidate stale exports, and record processing time',async({page})=>{
 await tool(page,'diff');const m=page.locator('.tool-mount');
 await m.locator('[name="before"]').fill(Array.from({length:1500},(_,i)=>'line '+i).join('\n'));
 await m.locator('[name="after"]').fill(Array.from({length:1500},(_,i)=>'line '+(i===700?'changed':i)).join('\n'));
 await m.getByRole('button',{name:'Compare',exact:true}).click();await m.locator('[name="before"]').focus();
 await expect(m.locator('.diff-summary')).toContainText('1 added · 1 removed');
 console.log('1500-line worker compute ms:',await m.locator('.diff-summary').getAttribute('data-compute-ms'));
 await expect(m.getByRole('button',{name:'Download comparison',exact:true})).toBeEnabled();
 await m.locator('[name="before"]').fill('changed again');await expect(m.getByRole('button',{name:'Download comparison',exact:true})).toBeDisabled();

});
test('tool pages contain crawler-readable metadata and real 1200 by 630 PNG cards',async({page,request})=>{
 for(const id of ['palette','mouse','image','text','screenshot','diff','file','cleanup','units','password','url']){
  const response=await request.get('/tools/'+id+'/');expect(response.status()).toBe(200);
  const html=await response.text();expect(html).toContain('https://rlawoals0529.github.io/tools/'+id+'/card.png');
  expect(html).toContain('<link rel="canonical" href="https://rlawoals0529.github.io/tools/'+id+'/">');
  const card=await request.get('/tools/'+id+'/card.png');expect(card.status()).toBe(200);
  const data=await card.body();expect(data.subarray(1,4).toString()).toBe('PNG');expect(data.readUInt32BE(16)).toBe(1200);expect(data.readUInt32BE(20)).toBe(630);
 }
 await page.goto('/tools/text/');await expect(page.locator('#active-tool-title')).toHaveText('Text inspector');
 await expect(page).toHaveTitle('Text inspector — James Kim Tools');
 await page.getByRole('button',{name:'Close tool',exact:true}).click();await expect(page).toHaveTitle('James Kim — Software Engineer');
});
test('offline access is opt-in, works after disconnection, and can be removed',async({page,context})=>{
 test.setTimeout(60000);await page.goto('/');
 expect(await page.evaluate(()=>navigator.serviceWorker.controller)).toBeNull();
 await page.getByRole('button',{name:'Make tools available offline',exact:true}).click();
 await expect(page.locator('.offline-status')).toContainText('offline copy is saved',{timeout:20000});
 await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
 await context.setOffline(true);await page.goto('/tools/text/');
 await expect(page.locator('#active-tool-title')).toHaveText('Text inspector');
 await page.locator('.tool-mount [name="input"]').fill('b2ZmbGluZQ==');await expect(page.locator('.tool-mount .tool-result')).toHaveText('offline');
 await context.setOffline(false);await page.getByRole('button',{name:'Remove offline copy',exact:true}).click();
 await expect(page.locator('.offline-status')).toContainText('Offline copy removed');
 expect(await page.evaluate(async()=> (await caches.keys()).filter(key=>key.startsWith('portfolio-toolbox-')).length)).toBe(0);
 await page.getByRole('button',{name:'Clear saved favorites and recent tools',exact:true}).click();await expect(page.locator('.toolbox-recent')).not.toContainText('Text inspector');
});

test('a pending background comparison can be canceled',async({page})=>{
 let intercepted=false,unblock:()=>void=()=>{};
 await page.route('**/diff.worker-*.js',async route=>{intercepted=true;await new Promise<void>(resolve=>{unblock=resolve;});await route.abort();});
 await tool(page,'diff');await expect.poll(()=>intercepted).toBe(true);
 await page.locator('.tool-mount').getByRole('button',{name:'Cancel comparison',exact:true}).click();
 await expect(page.locator('.diff-summary')).toContainText('canceled');unblock();
});

test('offline updates wait for an explicit reload and replace the cached version',async({page})=>{
 test.setTimeout(60000);
 const path='dist/sw.js',original=await readFile(path,'utf8');
 try{
  await page.goto('/tools/text/');
  await page.getByRole('button',{name:'Make tools available offline',exact:true}).click();
  await expect(page.locator('.offline-status')).toContainText('offline copy is saved',{timeout:20000});
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.locator('.tool-mount [name="input"]').fill('Y2hhbmdlZA==');await expect(page.locator('.tool-mount .tool-result')).toHaveText('changed');
  const changed=original.replace(/const CACHE="[^"]+"/,'const CACHE="portfolio-toolbox-update-test"');
  expect(changed).not.toBe(original);await writeFile(path,changed);
  await page.getByRole('button',{name:'Check for an offline update',exact:true}).click();
  await expect(page.locator('.offline-update')).toBeVisible({timeout:20000});
  await expect(page.locator('.tool-mount .tool-result')).toHaveText('changed');
  await page.getByRole('button',{name:'Reload to update',exact:true}).click();
  await expect(page.locator('.tool-mount .tool-result')).toHaveText('Hello, world.',{timeout:20000});
  expect(await page.evaluate(async()=> (await caches.keys()).includes('portfolio-toolbox-update-test'))).toBe(true);
 }finally{
  await writeFile(path,original);
  await page.evaluate(async()=>{await(await navigator.serviceWorker.getRegistration('/'))?.unregister();for(const key of await caches.keys())if(key.startsWith('portfolio-toolbox-'))await caches.delete(key);}).catch(()=>{});
 }
});

test('catalog expands on demand, filters categories, and offers a compact view',async({page})=>{
 await page.goto('/');await expect(page.locator('.tool-tile')).toHaveCount(6);
 await page.getByRole('button',{name:'Show all 11 tools',exact:true}).click();await expect(page.locator('.tool-tile')).toHaveCount(11);
 await page.locator('#tool-category').selectOption('Everyday');await expect(page.locator('.tool-tile')).toHaveCount(3);
 await page.getByRole('button',{name:'Compact list',exact:true}).click();await expect(page.locator('.toolbox-catalog')).toHaveClass(/is-compact/);
 await page.setViewportSize({width:390,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('image tools open with a labeled demo and source details avoid duplicated links',async({page})=>{
 await tool(page,'screenshot');await expect(page.locator('.image-origin')).toContainText('Demo image');
 await expect(page.locator('.image-dimensions')).toContainText('960 × 600 original');
 await page.locator('.tool-provenance summary').click();await expect(page.locator('.tool-source a')).toHaveCount(1);
});
test('text cleanup provides counts and useful transformations',async({page})=>{
 await tool(page,'cleanup');const m=page.locator('.tool-mount');
 await m.locator('[name="input"]').fill(' apple \nbanana\napple');
 await m.getByRole('button',{name:'Use result as input',exact:true}).click();
 await m.locator('[name="action"]').selectOption('deduplicate');await expect(m.locator('.tool-result')).toHaveText('apple\nbanana');
 await expect(m.locator('.text-counts')).toContainText('Words');await m.getByRole('button',{name:'Clear',exact:true}).click();await expect(m.locator('[name="input"]')).toHaveValue('');
});
test('everyday unit conversion handles temperature and binary file sizes',async({page})=>{
 await tool(page,'units');const m=page.locator('.tool-mount');
 await m.locator('[name="category"]').selectOption('temperature');await m.locator('[name="from"]').selectOption('F');await m.locator('[name="to"]').selectOption('C');await m.locator('[name="amount"]').fill('32');await expect(m.locator('.tool-result')).toHaveText('0 Celsius');
 await m.locator('[name="category"]').selectOption('data');await m.locator('[name="from"]').selectOption('MiB');await m.locator('[name="to"]').selectOption('B');await m.locator('[name="amount"]').fill('1');await expect(m.locator('.tool-result')).toContainText('1,048,576');
});
test('password generation is explicit and clears when options change',async({page})=>{
 await tool(page,'password');const m=page.locator('.tool-mount');await expect(m.locator('[name="output"]')).toHaveValue('');
 await m.getByRole('button',{name:'Generate password',exact:true}).click();expect((await m.locator('[name="output"]').inputValue()).length).toBe(20);
 await m.getByRole('button',{name:'Show password',exact:true}).click();await expect(m.locator('[name="output"]')).toHaveAttribute('type','text');
 await m.locator('[name="length"]').fill('24');await m.locator('[name="length"]').blur();await expect(m.locator('[name="output"]')).toHaveValue('');
});
test('URL cleanup preserves useful parameters and renders hostile text literally',async({page})=>{
 await tool(page,'url');const m=page.locator('.tool-mount');await m.locator('[name="input"]').fill('https://example.com/?q=%3Cimg%20src=x%3E&utm_source=test#results');
 await expect(m.locator('.tool-result')).not.toContainText('utm_source');
 await m.locator('summary').click();await expect(m.locator('.url-parameter-list')).toContainText('<img src=x>');await expect(m.locator('.url-parameter-list img')).toHaveCount(0);
});
for(const id of ['cleanup','units','password','url'])test(id+' fits small screens and retains theme contrast',async({page})=>{
 await tool(page,id);for(const width of [1440,768,390]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.setViewportSize({width:1280,height:900});const probe=await probeContrast(page,themes);expect(probe.failures,describeFailures(probe.failures)).toEqual([]);
});
