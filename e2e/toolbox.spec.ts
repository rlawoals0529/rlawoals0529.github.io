import {test,expect,type Download} from '@playwright/test';
import {probeContrast,describeFailures} from './contrast-probe';
import themes from '../src/theme/palettes.json' with {type:'json'};
async function pngSize(download:Download) {
 const stream=await download.createReadStream();expect(stream).toBeTruthy();
 const chunks:Buffer[]=[];for await(const chunk of stream!)chunks.push(Buffer.from(chunk));
 const bytes=Buffer.concat(chunks);expect(bytes.subarray(1,4).toString()).toBe('PNG');
 return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
}
async function tool(page:import('@playwright/test').Page,id:string){await page.goto('/?tool='+id+'#toolbox');await expect(page.locator('.tool-mount .tool-status')).toHaveCount(1);}
test('all seven tools have direct links, favorites, recent tools, and combined search',async({page})=>{
 await page.goto('/');await expect(page.locator('.tool-tile')).toHaveCount(7);
 await page.getByRole('button',{name:'Pin Palette playground',exact:true}).click();
 await page.reload();await expect(page.getByRole('button',{name:'Unpin Palette playground',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('Control+k');const dialog=page.getByRole('dialog',{name:'Find a project or tool'});
 await expect(dialog).toBeVisible();await dialog.getByRole('searchbox').fill('Palette');
 await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
 await expect(page.locator('#active-tool-title')).toHaveText('Palette playground');await expect(page).toHaveURL(/tool=palette/);
 await page.reload();await expect(page.locator('#active-tool-title')).toHaveText('Palette playground');
 await expect(page.locator('.toolbox-recent')).toContainText('Palette playground');
 await page.getByRole('button',{name:'Close tool',exact:true}).click();await expect(page.locator('.tool-workspace')).toBeHidden();
 await page.getByRole('button',{name:'Clear recent',exact:true}).click();await expect(page.locator('.toolbox-recent')).not.toContainText('Palette playground');
});
test('palette controls export actual PNG files and valid CSS',async({page})=>{
 await tool(page,'palette');
 const mount=page.locator('.tool-mount');await mount.locator('[name="angle"]').evaluate(el=>{(el as HTMLInputElement).value='90';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(mount.locator('.tool-code')).toContainText('linear-gradient(90deg');
 await mount.getByRole('button',{name:'Add color',exact:true}).click();await expect(mount.locator('input[type=color]')).toHaveCount(5);
 await mount.getByRole('button',{name:'Remove last color',exact:true}).click();await expect(mount.locator('input[type=color]')).toHaveCount(4);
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
 await m.locator('[name="after"]').fill('x\n'.repeat(301));await m.getByRole('button',{name:'Compare',exact:true}).click();await expect(m.locator('.tool-status')).toContainText('300 lines');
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
