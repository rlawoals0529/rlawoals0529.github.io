export const MAX_TEXT = 50000;
export function gradientCSS(colors: string[], angle: number): string {
  if (colors.length < 2 || colors.length > 5 || colors.some(c => !/^#[0-9a-f]{6}$/i.test(c))) throw new Error('Choose two to five valid colors.');
  if (!Number.isFinite(angle)) throw new Error('Choose an angle.');
  return 'linear-gradient(' + Math.round(angle) + 'deg, ' + colors.map((c,i) => c + ' ' + Math.round(i * 100 / (colors.length - 1)) + '%').join(', ') + ')';
}
export function convertMouse(dpi: number, sensitivity: number, from: number, to: number, targetDpi = dpi) {
  if (![dpi,targetDpi,sensitivity,from,to].every(n => Number.isFinite(n) && n > 0) || dpi > 100000 || targetDpi > 100000 || sensitivity > 1000) throw new Error('Enter positive DPI and sensitivity values within the shown limits.');
  return { sensitivity: sensitivity * dpi * from / targetDpi / to, cm: 914.4 / (dpi * sensitivity * from) };
}
export type TextMode = 'base64' | 'encode' | 'json' | 'url' | 'timestamp' | 'hex';
export function inspectText(input: string, mode: TextMode): string {
  if (input.length > MAX_TEXT) throw new Error('Keep input within 50,000 characters.');
  if (!input.trim()) return 'Enter text or load an example.';
  try {
    if (mode === 'json') return JSON.stringify(JSON.parse(input), null, 2);
    if (mode === 'encode') {
      const bytes = new TextEncoder().encode(input);
      return btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    }
    if (mode === 'url') return decodeURIComponent(input.replace(/\+/g,' '));
    if (mode === 'timestamp') {
      const raw = input.trim();
      if (!/^-?\d{1,15}$/.test(raw)) throw new Error('Enter a Unix timestamp in seconds or milliseconds.');
      const n = Number(raw), ms = raw.replace('-','').length <= 10 ? n * 1000 : n;
      const date = new Date(ms);
      if (!Number.isFinite(date.getTime())) throw new Error('Timestamp is outside the supported date range.');
      return date.toISOString() + '\nUTC · ' + (ms === n ? 'milliseconds' : 'seconds');
    }
    let bytes: Uint8Array;
    if (mode === 'hex') {
      const raw = input.trim().replace(/\s/g,'');
      if (!/^(?:[0-9a-f]{2})+$/i.test(raw)) throw new Error('Use pairs of hexadecimal characters, such as 48 65 6c 6c 6f.');
      bytes = Uint8Array.from(raw.match(/../g)!, value => parseInt(value,16));
    } else {
      const raw = input.trim().replace(/-/g,'+').replace(/_/g,'/');
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(raw) || raw.length % 4 === 1) throw new Error('Enter valid Base64 text.');
      bytes = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
    }
    return new TextDecoder('utf-8',{fatal:true}).decode(bytes) || '(Empty text)';
  } catch (error) {
    if (error instanceof SyntaxError && mode === 'json') throw new Error('This is not valid JSON. Check quotes, commas, and brackets.');
    if (error instanceof URIError) throw new Error('This contains an incomplete or invalid URL escape.');
    if (error instanceof Error && error.message.startsWith('Enter ')) throw error;
    if (mode === 'base64' || mode === 'hex') throw new Error('This cannot be read as UTF-8 text. It may contain binary data or be another format.');
    throw error;
  }
}
export type DiffRow = {kind:'same'|'added'|'removed';text:string};
export function compareLines(before: string, after: string, ignoreSpace = false): DiffRow[] {
  if (before.length > 200000 || after.length > 200000) throw new Error('Keep each input within 200,000 characters.');
  const a = before.replace(/\r\n/g,'\n').split('\n'), b = after.replace(/\r\n/g,'\n').split('\n');
  if (a.length > 2000 || b.length > 2000) throw new Error('Compare up to 2,000 lines on each side.');
  const aa=ignoreSpace?a.map(s=>s.trim()):a,bb=ignoreSpace?b.map(s=>s.trim()):b;
  const equal = (i:number,j:number) => aa[i] === bb[j];
  const dp = Array.from({length:a.length+1},() => new Uint16Array(b.length+1));
  for (let i=a.length-1;i>=0;i--) for(let j=b.length-1;j>=0;j--) dp[i]![j] = equal(i,j) ? dp[i+1]![j+1]!+1 : Math.max(dp[i+1]![j]!,dp[i]![j+1]!);
  const out: DiffRow[] = []; let i=0,j=0;
  while(i<a.length || j<b.length) {
    if(i<a.length && j<b.length && equal(i,j)) { out.push({kind:'same',text:b[j++]!});i++; }
    else if(j<b.length && (i===a.length || dp[i]![j+1]! > dp[i+1]![j]!)) out.push({kind:'added',text:b[j++]!});
    else out.push({kind:'removed',text:a[i++]!});
  }
  return out;
}
export function signature(bytes: Uint8Array): string {
  const head = Array.from(bytes.slice(0,12),b=>String.fromCharCode(b)).join('');
  if(bytes[0]===137 && head.slice(1,4)==='PNG') return 'PNG image';
  if(bytes[0]===255 && bytes[1]===216 && bytes[2]===255) return 'JPEG image';
  if(head.startsWith('RIFF') && head.slice(8,12)==='WEBP') return 'WebP image';
  if(head.startsWith('%PDF-')) return 'PDF document';
  if(head.startsWith('PK')) return 'ZIP container (possibly Office or another ZIP-based format)';
  if(head.startsWith('GIF8')) return 'GIF image';
  return 'No recognized signature in the first bytes';
}
export function imageSize(bytes: Uint8Array): {width:number;height:number} {
  const d = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const kind = signature(bytes);
  if(kind==='PNG image' && bytes.length>=24) {
    let p=8,count=0;
    while(p+12<=bytes.length && count++<4096) {
      const length=d.getUint32(p);if(length>bytes.length-p-12) break;
      const type=String.fromCharCode(...bytes.slice(p+4,p+8));
      if(type==='acTL') throw new Error('Animated PNG is not supported.');
      if(type==='IDAT') break;
      p+=length+12;
    }
    return {width:d.getUint32(16),height:d.getUint32(20)};
  }
  if(kind==='JPEG image') {
    let p=2;
    while(p+8<bytes.length) {
      if(bytes[p]!==255) {p++;continue;}
      const marker=bytes[p+1]!;p+=2;
      if(marker===217 || marker===218) break;
      const length=d.getUint16(p);
      if(length<2 || p+length>bytes.length) break;
      if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) return {width:d.getUint16(p+5),height:d.getUint16(p+3)};
      p+=length;
    }
  }
  if(kind==='WebP image' && bytes.length>=30) {
    const chunk=String.fromCharCode(...bytes.slice(12,16));
    if(chunk==='VP8X') {
      if((bytes[20]! & 2)!==0) throw new Error('Animated WebP is not supported.');
      return {width:1+bytes[24]!+(bytes[25]!<<8)+(bytes[26]!<<16),height:1+bytes[27]!+(bytes[28]!<<8)+(bytes[29]!<<16)};
    }
    if(chunk==='VP8 ' && bytes[23]===157 && bytes[24]===1 && bytes[25]===42) return {width:d.getUint16(26,true)&16383,height:d.getUint16(28,true)&16383};
    if(chunk==='VP8L' && bytes[20]===47) {const bits=d.getUint32(21,true);return {width:(bits&16383)+1,height:((bits>>>14)&16383)+1};}
  }
  throw new Error('Choose a supported still PNG, JPEG, or WebP image.');
}
export function admitImage(bytes: Uint8Array, size: number) {
  if(size>10*1024*1024) throw new Error('Choose an image smaller than 10 MiB.');
  const dimensions=imageSize(bytes);
  if(dimensions.width<1 || dimensions.height<1 || dimensions.width>8192 || dimensions.height>8192 || dimensions.width*dimensions.height>16000000) throw new Error('Choose an image up to 16 million pixels and 8,192 pixels per side.');
  return dimensions;
}
export function fitImage(width:number,height:number,maxWidth:number) {
  const scale=Math.min(1,maxWidth/width,4096/width,4096/height);
  return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}

export function contrastRatio(foreground:string,background:string) {
 const luminance=(hex:string)=>{
  if(!/^#[0-9a-f]{6}$/i.test(hex))throw new Error('Use six-digit hex colors, such as #162E75.');
  const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
  return channels[0]!*.2126+channels[1]!*.7152+channels[2]!*.0722;
 };
 const a=luminance(foreground),b=luminance(background);
 return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
export function readableForeground(background:string) {
 return contrastRatio('#000000',background)>=contrastRatio('#FFFFFF',background)?'#000000':'#FFFFFF';
}
