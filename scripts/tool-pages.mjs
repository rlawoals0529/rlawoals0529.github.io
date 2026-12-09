import {readFile,writeFile,mkdir,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const catalog=JSON.parse(await readFile('src/tools/catalog.json','utf8'));
const html=await readFile('dist/index.html','utf8'),origin='https://rlawoals0529.github.io';
const escape=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const glyphs={
 '&':[12,18,20,8,21,18,13],
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],
 E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],
 I:[31,4,4,4,4,4,31],J:[7,2,2,2,18,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],
 Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
 U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],'/':[1,2,2,4,8,8,16],'.':[0,0,0,0,0,6,6],' ':[0,0,0,0,0,0,0],
 '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],
 '4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],
 '8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14]
};
const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let n=0;n<8;n++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(type,data){const all=Buffer.concat([Buffer.from(type),data]);let c=0xffffffff;for(const b of all)c=crcTable[(c^b)&255]^(c>>>8);const head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([head,all,tail]);}
function card(tool){
 const width=1200,height=630,stride=width*4+1,raw=Buffer.alloc(stride*height);
 function pixel(x,y,color){if(x<0||x>=width||y<0||y>=height)return;const i=y*stride+1+x*4;raw[i]=color[0];raw[i+1]=color[1];raw[i+2]=color[2];raw[i+3]=255;}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const light=Math.max(0,1-Math.hypot((x-1000)/1100,(y-150)/750));pixel(x,y,[Math.round(7+31*light),Math.round(13+55*light),Math.round(34+107*light)]);}
 const rect=(x,y,w,h,color)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)pixel(xx,yy,color);};
 const text=(s,x,y,scale,color)=>{let xx=x;for(const letter of s.toUpperCase()){const rows=glyphs[letter]??glyphs[' '];rows.forEach((row,yy)=>{for(let bit=0;bit<5;bit++)if(row&(1<<(4-bit)))rect(xx+bit*scale,y+yy*scale,scale,scale,color);});xx+=scale*6;}};
 text('JAMES KIM / TOOLS',72,64,3,[204,214,240]);rect(72,140,1056,1,[100,121,171]);
 const lines=[];let line='';for(const word of tool.name.toUpperCase().split(' ')){if((line+' '+word).trim().length>22){lines.push(line);line=word;}else line=(line+' '+word).trim();}if(line)lines.push(line);
 lines.forEach((s,i)=>text(s,72,220+i*84,8,[245,245,252]));
 text(tool.category.toUpperCase()+' / BROWSER TOOL',72,455,3,[204,214,240]);text('RLAWOALS0529.GITHUB.IO',72,545,3,[158,180,228]);
 const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=8;header[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
for(const tool of catalog){
 const url=origin+'/tools/'+tool.id+'/',title=tool.name+' — James Kim Tools',description=tool.description+' Runs locally in your browser.';
 let page=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+escape(title)+'</title>');
 for(const [attribute,key,value]of [
  ['name','description',description],['property','og:title',title],['property','og:description',description],
  ['property','og:url',url],['property','og:image',url+'card.png'],['property','og:image:alt',tool.name+' — a local browser tool by James Kim'],
  ['name','twitter:title',title],['name','twitter:description',description],['name','twitter:image',url+'card.png']
 ])page=page.replace(new RegExp('<meta '+attribute+'="'+key+'" content="[^"]*">'),'<meta '+attribute+'="'+key+'" content="'+escape(value)+'">');
 page=page.replace(/<link rel="canonical" href="[^"]*">/,'<link rel="canonical" href="'+url+'">');
 const dir=join('dist','tools',tool.id);await mkdir(dir,{recursive:true});await writeFile(join(dir,'index.html'),page);await writeFile(join(dir,'card.png'),card(tool));
}
async function files(dir,prefix=''){const out=[];for(const entry of await readdir(dir,{withFileTypes:true})){const path=prefix+'/'+entry.name;if(entry.isDirectory())out.push(...await files(join(dir,entry.name),path));else out.push(path);}return out;}
const all=(await files('dist')).filter(path=>path!=='/sw.js');
let size=0;const revision=createHash('sha256');
for(const path of all){const bytes=await readFile(join('dist',path.slice(1)));size+=(await stat(join('dist',path.slice(1)))).size;revision.update(path).update(bytes);}
const precache=[...all.filter(path=>!path.endsWith('.html')),'/',...catalog.map(tool=>'/tools/'+tool.id+'/')];
const cache='portfolio-toolbox-'+revision.digest('hex').slice(0,16),worker=await readFile('scripts/offline-worker.js','utf8');
await writeFile('dist/sw.js',worker.replace('__CACHE__',JSON.stringify(cache)).replace('__FILES__',JSON.stringify(precache)));
console.log('Generated '+catalog.length+' tool pages and PNG share cards. Offline precache: '+precache.length+' files, '+size+' bytes, '+cache);
