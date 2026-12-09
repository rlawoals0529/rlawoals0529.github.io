export function countText(text:string) {
 if(text.length>50000)throw new Error('Keep the text within 50,000 characters.');
 const words=text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)??[];
 const characters=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].length:Array.from(text).length;
 return {words:words.length,characters,lines:text?text.split(/\r\n|\r|\n/).length:0,bytes:new TextEncoder().encode(text).length,readingSeconds:Math.ceil(words.length/200*60)};
}
export function cleanText(text:string,mode:string) {
 if(text.length>50000)throw new Error('Keep the text within 50,000 characters.');
 const lines=text.replace(/\r\n|\r/g,'\n').split('\n');
 if(mode==='trim')return lines.map(line=>line.trim()).join('\n').trim();
 if(mode==='deduplicate')return [...new Set(lines)].join('\n');
 if(mode==='blank')return lines.filter(line=>line.trim()).join('\n');
 if(mode==='sort')return [...lines].sort((a,b)=>a.localeCompare(b)).join('\n');
 if(mode==='upper')return text.toLocaleUpperCase();
 if(mode==='lower')return text.toLocaleLowerCase();
 throw new Error('Choose a supported cleanup action.');
}
export const UNIT_GROUPS:Record<string,{label:string;units:Record<string,{label:string;factor:number}>}>={
 length:{label:'Length',units:{m:{label:'Meters',factor:1},cm:{label:'Centimeters',factor:.01},mm:{label:'Millimeters',factor:.001},km:{label:'Kilometers',factor:1000},in:{label:'Inches',factor:.0254},ft:{label:'Feet',factor:.3048},yd:{label:'Yards',factor:.9144},mi:{label:'Miles',factor:1609.344}}},
 mass:{label:'Weight / mass',units:{kg:{label:'Kilograms',factor:1},g:{label:'Grams',factor:.001},lb:{label:'Pounds',factor:.45359237},oz:{label:'Ounces',factor:.028349523125}}},
 temperature:{label:'Temperature',units:{C:{label:'Celsius',factor:1},F:{label:'Fahrenheit',factor:1},K:{label:'Kelvin',factor:1}}},
 data:{label:'File sizes',units:{B:{label:'Bytes',factor:1},KB:{label:'KB (1,000 bytes)',factor:1000},MB:{label:'MB (1,000,000 bytes)',factor:1e6},GB:{label:'GB (1,000,000,000 bytes)',factor:1e9},KiB:{label:'KiB (1,024 bytes)',factor:1024},MiB:{label:'MiB (1,048,576 bytes)',factor:1048576},GiB:{label:'GiB (1,073,741,824 bytes)',factor:1073741824}}},
 time:{label:'Time',units:{s:{label:'Seconds',factor:1},ms:{label:'Milliseconds',factor:.001},min:{label:'Minutes',factor:60},h:{label:'Hours',factor:3600},day:{label:'Days',factor:86400}}}
};
export function convertUnit(amount:number,group:string,from:string,to:string) {
 const category=UNIT_GROUPS[group],a=category?.units[from],b=category?.units[to];
 if(!category||!a||!b||!Number.isFinite(amount)||Math.abs(amount)>1e15)throw new Error('Enter a finite amount up to 1,000,000,000,000,000 and valid units.');
 if(group==='temperature'){const c=from==='F'?(amount-32)*5/9:from==='K'?amount-273.15:amount;if(c< -273.15-1e-9)throw new Error('Temperature cannot be below absolute zero.');return to==='F'?c*9/5+32:to==='K'?c+273.15:c;}
 if(amount<0)throw new Error('Use a non-negative amount for this category.');
 return amount*a.factor/b.factor;
}
export function cleanURL(input:string,removeTracking=true,removeFragment=false) {
 if(input.length>50000)throw new Error('Keep the URL within 50,000 characters.');
 let url:URL;try{url=new URL(input);}catch{throw new Error('Enter a complete URL starting with https:// or http://.');}
 if(!['https:','http:'].includes(url.protocol))throw new Error('This tool accepts only HTTP and HTTPS URLs.');
 const removed:string[]=[];
 if(removeTracking)for(const key of [...url.searchParams.keys()])if(/^utm_/i.test(key)||/^(gclid|fbclid|msclkid|dclid|mc_cid|mc_eid)$/i.test(key)){removed.push(key);url.searchParams.delete(key);}
 if(removeFragment&&url.hash){removed.push('fragment');url.hash='';}
 return {url:url.href,removed,parameters:[...url.searchParams.entries()]};
}
export const PASSWORD_SETS={lower:'abcdefghijklmnopqrstuvwxyz',upper:'ABCDEFGHIJKLMNOPQRSTUVWXYZ',digits:'0123456789',symbols:'!@#$%^&*()-_=+[]{};:,.?'};
export function generatePassword(length:number,selected:(keyof typeof PASSWORD_SETS)[],avoidLookalikes=false) {
 if(!Number.isInteger(length)||length<8||length>128)throw new Error('Choose a whole-number length from 8 to 128.');
 const sets=selected.map(key=>PASSWORD_SETS[key]).filter(Boolean).map(set=>avoidLookalikes?set.replace(/[Il1O0]/g,''):set);
 if(!sets.length)throw new Error('Select at least one character group.');
 const pool=sets.join(''),limit=0x100000000-(0x100000000%pool.length),random=new Uint32Array(1);
 const pick=()=>{do{crypto.getRandomValues(random);}while(random[0]!>=limit);return pool[random[0]!%pool.length]!;};
 for(let attempt=0;attempt<256;attempt++){const candidate=Array.from({length},pick).join('');if(sets.every(set=>[...candidate].some(c=>set.includes(c))))return candidate;}
 throw new Error('Could not generate a value with those options. Try again.');
}
