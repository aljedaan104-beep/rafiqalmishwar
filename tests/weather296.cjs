const assert=require('node:assert/strict');
const {createWeatherFetcher}=require('../js/00-runtime.js');
(async()=>{
 let calls=0,resolve;
 const get=createWeatherFetcher(()=>{calls++;return new Promise(r=>resolve=r)});
 const a=get('a'),b=get('a');await Promise.resolve();assert.equal(calls,1);
 resolve({data:{x:[1]}});const [x,y]=await Promise.all([a,b]);x.x.push(2);assert.deepEqual(y,{x:[1]});
 const c=get('a');await Promise.resolve();assert.equal(calls,2);resolve({data:null});assert.equal(await c,null);
 const d=get('a');await Promise.resolve();assert.equal(calls,3);resolve({data:{ok:true}});assert.deepEqual(await d,{ok:true});
 let n=0;const fail=createWeatherFetcher(async()=>{if(++n===1)throw Error('offline');return {data:1}});await assert.rejects(fail('x'));assert.equal(await fail('x'),1);
 console.log('weather296 PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
