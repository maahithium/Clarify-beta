import test from "node:test";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp as initClient, deleteApp as deleteClient } from "firebase/app";
import { getFirestore as clientFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, terminate } from "firebase/firestore";
import { getAuth, connectAuthEmulator, signInAnonymously } from "firebase/auth";
import { reserveQuota } from "./quota.mjs";

test("Firestore emulator: atomic limits, UTC reset and client isolation", {timeout:120000}, async () => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST,"127.0.0.1:8080");
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,"127.0.0.1:9099");
  const projectId="demo-clarify";
  const admin=initializeApp({projectId},"quota-integration");
  const db=getFirestore(admin);
  const app=initClient({projectId,apiKey:"demo-api-key",authDomain:"demo-clarify.firebaseapp.com"},"quota-client");
  const client=clientFirestore(app);
  connectFirestoreEmulator(client,"127.0.0.1",8080);
  const auth=getAuth(app);
  connectAuthEmulator(auth,"http://127.0.0.1:9099",{disableWarnings:true});
  const now=new Date("2026-12-15T12:00:00Z");
  try {
    const same=await Promise.all(Array.from({length:7},()=>reserveQuota(db,"same-user",{now})));
    assert.equal(same.filter(Boolean).length,5);
    const users=Array.from({length:6},(_,i)=>"user-"+i);
    for (let i=0;i<5;i++) await Promise.all(users.map(uid=>reserveQuota(db,uid,{now})));
    const global=db.collection("serverAiQuota").doc("global-2026-12-15");
    assert.equal((await global.get()).get("count"),30);
    assert.equal(await reserveQuota(db,"new-user",{now}),false);
    assert.equal(await reserveQuota(db,"same-user",{now:new Date("2026-12-16T00:00:00Z")}),true);
    const counter=doc(client,"serverAiQuota","global-2026-12-15");
    await assert.rejects(getDoc(counter),e=>e.code==="permission-denied");
    await signInAnonymously(auth);
    await assert.rejects(getDoc(counter),e=>e.code==="permission-denied");
    await assert.rejects(setDoc(counter,{count:0}),e=>e.code==="permission-denied");
    assert.equal((await global.get()).get("count"),30);
  } finally {
    await terminate(client);
    await deleteClient(app);
    await db.terminate();
    await deleteApp(admin);
  }
});
