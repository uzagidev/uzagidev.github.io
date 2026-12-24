function m(i){const s=document.createElement("pre");s.style.cssText="position:fixed;left:8px;bottom:8px;z-index:9;margin:0;padding:8px 10px;max-width:92vw;white-space:pre-wrap;font:12px/1.5 monospace;color:#7fe8cf;background:rgb(0 0 0/.8);user-select:text;pointer-events:auto",document.body.append(s);const o=[];let c=0,a=performance.now(),r=0;const f=(t,e,n)=>{o.push(`${(t/1e3).toFixed(1)}s: ${Math.round(e)}ms ${n}`),o.length>12&&o.shift()};return PerformanceObserver.supportedEntryTypes.includes("longtask")&&new PerformanceObserver(t=>{for(const e of t.getEntries())e.duration>100&&f(e.startTime,e.duration,"(CPU)")}).observe({type:"longtask",buffered:!0}),(t,e)=>{c++,r=Math.max(r,t);const n=performance.now();if(t>100&&f(n,t,e),n-a<500)return;const p=Math.round(c*1e3/(n-a));s.textContent=`${p} fps, chậm nhất ${Math.round(r)}ms
${e}
${i}
Khựng:
${o.join(`
`)||"chưa có"}`,c=r=0,a=n}}export{m as makeMeter};
