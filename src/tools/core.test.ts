import {describe,it,expect} from 'vitest';
import {gradientCSS,convertMouse,inspectText,compareLines,signature,admitImage,fitImage,contrastRatio,readableForeground} from './core';
describe('tool calculations and input boundaries',()=>{
 it('keeps physical turn distance across games and DPI changes',()=>{
   const r=convertMouse(800,1,.022,.07,1600);
   expect(r.sensitivity).toBeCloseTo(.157142857142857);
   expect(r.cm).toBeCloseTo(51.954545);
   expect(convertMouse(1600,r.sensitivity,.07,.022,800).sensitivity).toBeCloseTo(1);
   expect(()=>convertMouse(0,1,.022,.07)).toThrow();
 });
 it('exports validated multi-stop CSS and limits colors',()=>{
   expect(gradientCSS(['#000000','#ffffff'],90)).toBe('linear-gradient(90deg, #000000 0%, #ffffff 100%)');
   expect(()=>gradientCSS(['red','blue'],90)).toThrow();
   expect(()=>gradientCSS(['#000000'],90)).toThrow();
 });
 it('handles Unicode text, URL-safe Base64, JSON and malformed data',()=>{
   expect(inspectText('Q2Fmw6kg4piV','base64')).toBe('Café ☕');
   expect(inspectText(inspectText('Café ☕','encode'),'base64')).toBe('Café ☕');
   expect(inspectText('{"local":true}','json')).toContain('"local": true');
   expect(inspectText('hello%20world%21','url')).toBe('hello world!');
   expect(inspectText('48 65 6c 6c 6f','hex')).toBe('Hello');
   expect(()=>inspectText('not valid!','base64')).toThrow();
   expect(()=>inspectText('%ZZ','url')).toThrow();
   expect(()=>inspectText('{','json')).toThrow();
   expect(()=>inspectText('a'.repeat(50001),'encode')).toThrow();
 });
 it('interprets timestamps with an explicit UTC result',()=>{
   expect(inspectText('1735689600','timestamp')).toBe('2025-01-01T00:00:00.000Z\nUTC · seconds');
   expect(inspectText('1735689600000','timestamp')).toContain('UTC · milliseconds');
   expect(()=>inspectText('tomorrow','timestamp')).toThrow();
 });
 it('compares additions, deletions, whitespace and empty sides',()=>{
   expect(compareLines('a\nb','a\nc')).toEqual([{kind:'same',text:'a'},{kind:'removed',text:'b'},{kind:'added',text:'c'}]);
   expect(compareLines(' x ','x',true)).toEqual([{kind:'same',text:'x'}]);
   expect(compareLines('','x').some(r=>r.kind==='added'&&r.text==='x')).toBe(true);
   expect(()=>compareLines('x\n'.repeat(2001),'')).toThrow();
 });
 it('identifies common containers without trusting the extension',()=>{
   expect(signature(new TextEncoder().encode('%PDF-1.7'))).toBe('PDF document');
   expect(signature(new TextEncoder().encode('PK123'))).toContain('ZIP');
   expect(signature(new Uint8Array([1,2,3]))).toContain('No recognized');
 });
 it('rejects oversized rasters before decoding and fits without enlarging',()=>{
   const bytes=new Uint8Array(24);bytes.set([137,80,78,71,13,10,26,10]);const view=new DataView(bytes.buffer);view.setUint32(16,960);view.setUint32(20,600);
   expect(admitImage(bytes,100)).toEqual({width:960,height:600});
   expect(()=>admitImage(bytes,11*1024*1024)).toThrow();
   view.setUint32(16,100000);expect(()=>admitImage(bytes,100)).toThrow();
   expect(fitImage(960,600,2000)).toEqual({width:960,height:600});
   expect(fitImage(1920,1080,960)).toEqual({width:960,height:540});
 });
});

it('reports contrast accurately and suggests a readable solid foreground',()=>{
 expect(contrastRatio('#000000','#FFFFFF')).toBe(21);
 expect(contrastRatio('#123456','#123456')).toBe(1);
 for(const color of ['#FEE2CE','#162E75','#E78DA5','#888888','#070D22'])expect(contrastRatio(readableForeground(color),color)).toBeGreaterThanOrEqual(4.5);
 expect(()=>contrastRatio('red','#FFFFFF')).toThrow();
});
it('accepts larger bounded comparisons and rejects the new character limit',()=>{
 expect(compareLines('line\n'.repeat(1500),'line\n'.repeat(1500))).toHaveLength(1501);
 expect(()=>compareLines('x'.repeat(200001),'')).toThrow();
});
