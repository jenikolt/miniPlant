// Writes the static world geometry of the running page as triangle soup for bake_ao.py.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const OUT = path.join(os.tmpdir(), 'miniplant-bake'); fs.mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../index.html')).href;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true, args:['--enable-webgl','--ignore-gpu-blocklist']});
const p = await b.newPage(); p.on('pageerror',e=>console.log('PAGEERR',e.message));
await p.goto(PAGE);
await p.waitForFunction(()=>window.__MINIPLANT__?.ready?.(),null,{timeout:50000});
const out = await p.evaluate(()=>{
  const M=window.__MINIPLANT__, res={};
  const V=M.camera.position.constructor, X=M.scene.matrixWorld.constructor;
  const grab=(root,skip)=>{ const a=[]; const v=new V(), im=new X(), mw=new X();
    root.updateMatrixWorld(true);
    root.traverse(o=>{ if(!o.isMesh||!o.visible||o.material.transparent||o.material.isShaderMaterial||(skip&&skip(o))) return;
      const P=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:P.count, cnt=o.isInstancedMesh?o.count:1;
      for(let c=0;c<cnt;c++){ mw.copy(o.matrixWorld); if(o.isInstancedMesh){o.getMatrixAt(c,im); mw.multiply(im);}
        for(let i=0;i<n;i++){ v.fromBufferAttribute(P,I?I.getX(i):i).applyMatrix4(mw); a.push(v.x,v.y,v.z);} } });
    const f=new Float32Array(a), u=new Uint8Array(f.buffer); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s); };
  const up=(o,n)=>{while(o){if(o.name===n)return true;o=o.parent;}return false;};
  res.room=[]; res.room.push(grab(M.world.habitat.group,o=>o.name==='floor-tiles')); res.room.push(grab(M.world.hydro.group)); res.room.push(grab(M.world.props.group)); res.room.push(grab(M.world.lighting.group)); res.room.push(grab(M.world.drone.dock));
  res.mars=[grab(M.world.mars.group,o=>['regolith','sky-dome','pad-markings','rut'].includes(o.name)||up(o,'rover')||up(o,'mars-horizon'))];
  return res; });
for (const k in out) { const f = path.join(OUT, k + '.bin'); fs.writeFileSync(f, Buffer.concat(out[k].map(s=>Buffer.from(s,'base64')))); console.log(k, fs.statSync(f).size/36,'tris'); }
await b.close();
