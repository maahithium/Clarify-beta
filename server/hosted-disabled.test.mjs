import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/recycling-advice.js";

test("hosted handler returns a safe disabled response without cloud configuration", async () => {
  const before=process.env.ENABLE_HOSTED_AI;
  process.env.ENABLE_HOSTED_AI="false";
  const response={headers:{},statusCode:null,data:null,setHeader(k,v){this.headers[k]=v;},status(code){this.statusCode=code;return this;},json(data){this.data=data;return this;}};
  try {
    await handler({method:"POST",headers:{},body:{}},response);
    assert.equal(response.statusCode,503);
    assert.deepEqual(response.data,{error:"AI advice unavailable."});
    assert.equal(response.headers["Cache-Control"],"no-store");
  } finally {
    if(before===undefined)delete process.env.ENABLE_HOSTED_AI;
    else process.env.ENABLE_HOSTED_AI=before;
  }
});
