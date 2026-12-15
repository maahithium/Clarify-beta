import test from "node:test";
import assert from "node:assert/strict";
import {handleAdvice} from "./gateway.mjs";

const good={method:"POST",origin:"https://example.invalid",contentType:"application/json",authorization:"Bearer test.token",body:JSON.stringify({type:"tip",product:"Bottle",components:[{name:"Bottle",material:"PET",status:"RECYCLABLE"}]})};
function harness(overrides={}) {
  const calls={verify:0,reserve:0,advise:0};
  const deps={enabled:true,origin:good.origin,allowedUids:new Set(["u1"]),
    verify:async()=>{calls.verify++;return {uid:"u1",email_verified:true};},
    reserve:async()=>{calls.reserve++;return true;},
    advise:async()=>{calls.advise++;return {status:200,text:"Check local guidance."};},...overrides};
  return {deps,calls};
}
test("enabled, valid authenticated request reserves quota before inference",async()=>{
  const {deps,calls}=harness();
  assert.equal((await handleAdvice(good,deps)).status,200);
  assert.deepEqual(calls,{verify:1,reserve:1,advise:1});
});
test("disabled, wrong origin, wrong method, invalid body, missing token fail before provider",async()=>{
  const {deps,calls}=harness();
  for(const [request,override,status] of [[good,{enabled:false},503],[{...good,method:"GET"},{},405],[{...good,origin:"https://attacker.invalid"},{},403],[{...good,contentType:"text/plain"},{},415],[{...good,body:"x".repeat(8193)},{},413],[{...good,body:"{"},{},400],[{...good,body:'{"prompt":"free text"}'},{},400],[{...good,authorization:""},{},401]]) {
    assert.equal((await handleAdvice(request,{...deps,...override})).status,status);
  }
  assert.deepEqual(calls,{verify:0,reserve:0,advise:0});
});
test("revoked, unverified and unapproved identities are blocked",async()=>{
  const {deps,calls}=harness();
  assert.equal((await handleAdvice(good,{...deps,verify:async()=>{throw Error("invalid");}})).status,401);
  assert.equal((await handleAdvice(good,{...deps,verify:async()=>({uid:"u1",email_verified:false})})).status,403);
  assert.equal((await handleAdvice(good,{...deps,verify:async()=>({uid:"u2",email_verified:true})})).status,403);
  assert.equal(calls.reserve,0);assert.equal(calls.advise,0);
});
test("quota failure or exhaustion never reaches provider",async()=>{
  const {deps,calls}=harness();
  assert.equal((await handleAdvice(good,{...deps,reserve:async()=>false})).status,429);
  assert.equal((await handleAdvice(good,{...deps,reserve:async()=>{throw Error("db unavailable");}})).status,503);
  assert.equal(calls.advise,0);
});
test("provider errors are redacted and unusable output fails closed",async()=>{
  const {deps}=harness();
  for(const advise of [async()=>{throw Error("secret details");},async()=>({status:502}),async()=>({status:200,text:""}),async()=>({status:200,text:"x".repeat(1201)})]) {
    assert.deepEqual(await handleAdvice(good,{...deps,advise}),{status:502,data:{error:"AI advice unavailable."}});
  }
});
