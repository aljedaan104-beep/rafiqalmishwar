const assert=require('node:assert/strict');
const {sessionRequests}=require('../js/00-map-runtime.js');
(async()=>{
 let calls=0;const jobs=[];
 const api=sessionRequests({request:(key,type,signal)=>{calls++;return new Promise((resolve,reject)=>jobs.push({key,type,signal,resolve,reject}))}});
 const a=api.get('a','roadmap'),b=api.get('a','roadmap'),c=api.get('b','roadmap'),d=api.get('a','terrain');
 assert.equal(a,b);await Promise.resolve();assert.equal(calls,3);
 jobs[0].resolve('one');jobs[1].resolve('two');jobs[2].resolve('three');assert.deepEqual(await Promise.all([a,b,c,d]),['one','one','two','three']);
 const e=api.get('a','roadmap');await Promise.resolve();jobs[3].reject(new Error('failed'));await assert.rejects(e,/failed/);
 const f=api.get('a','roadmap');await Promise.resolve();jobs[4].resolve('retry');assert.equal(await f,'retry');
 let signal;const slow=sessionRequests({timeout:10,request:(k,t,s)=>{signal=s;return new Promise(()=>{})}});
 await assert.rejects(slow.get('a','roadmap'),/session-timeout/);assert.equal(signal.aborted,true);
 await assert.rejects(slow.get('a','roadmap'),/session-timeout/);
 console.log('session309: PASS');
})().catch(e=>{console.error(e);process.exitCode=1});
