import {compareLines} from './core';
type Request={id:number;before:string;after:string;ignoreSpace:boolean};
const scope=self as unknown as {onmessage:((event:MessageEvent<Request>)=>void)|null;postMessage:(value:unknown)=>void};
scope.onmessage=event=>{
 const {id,before,after,ignoreSpace}=event.data,start=performance.now();
 try{const rows=compareLines(before,after,ignoreSpace);scope.postMessage({id,rows,computeMs:performance.now()-start});}
 catch(error){scope.postMessage({id,error:error instanceof Error?error.message:'Unable to compare this input.'});}
};
