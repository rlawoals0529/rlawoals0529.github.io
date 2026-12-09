import {it,expect} from 'vitest';
import {countText,cleanText,convertUnit,cleanURL,generatePassword} from './essentials-core';
it('counts Unicode text and cleans lists without changing the original',()=>{
 expect(countText('Hello world').words).toBe(2);expect(countText('☕').characters).toBe(1);
 expect(countText('☕').bytes).toBe(3);expect(countText('').lines).toBe(0);
 expect(cleanText(' a \n a \n\n','trim')).toBe('a\na');
 expect(cleanText('a\na\nb','deduplicate')).toBe('a\nb');
 expect(cleanText('b\na','sort')).toBe('a\nb');expect(()=>countText('x'.repeat(50001))).toThrow();
});
it('converts lengths, mass, temperature, time and binary storage with known references',()=>{
 expect(convertUnit(1,'length','in','cm')).toBeCloseTo(2.54);
 expect(convertUnit(1,'mass','lb','kg')).toBe(.45359237);
 expect(convertUnit(32,'temperature','F','C')).toBe(0);
 expect(convertUnit(0,'temperature','C','K')).toBe(273.15);
 expect(convertUnit(1,'data','MiB','B')).toBe(1048576);
 expect(convertUnit(1,'data','MB','B')).toBe(1000000);
 expect(convertUnit(1,'time','h','min')).toBe(60);
 expect(()=>convertUnit(-1,'temperature','K','C')).toThrow();
 expect(()=>convertUnit(Infinity,'length','m','cm')).toThrow();
});
it('cleans only selected URL fields and never accepts executable schemes',()=>{
 const cleaned=cleanURL('https://example.com/?q=mouse&utm_source=test&gclid=123#results');
 expect(cleaned.url).toBe('https://example.com/?q=mouse#results');expect(cleaned.parameters).toEqual([['q','mouse']]);
 expect(cleanURL('https://example.com/#x',false,true).url).toBe('https://example.com/');
 expect(()=>cleanURL('javascript:alert(1)')).toThrow();expect(()=>cleanURL('hello')).toThrow();
});
it('generates bounded random values from selected groups without lookalikes',()=>{
 const value=generatePassword(24,['lower','upper','digits','symbols'],true);
 expect(value).toHaveLength(24);expect(value).toMatch(/[a-z]/);expect(value).toMatch(/[A-Z]/);expect(value).toMatch(/[2-9]/);
 expect(value).not.toMatch(/[Il1O0]/);
 expect(generatePassword(8,['digits'])).toMatch(/^\d{8}$/);
 expect(()=>generatePassword(7,['digits'])).toThrow();expect(()=>generatePassword(20,[])).toThrow();
});
