const assert = require("node:assert/strict");
const run = require("../src/practice.js");
for (const [n, fromStart, mixed] of [
  [0,0,0], [25,0,0], [100,5,68], [250,23,100], [1000,91,100], [2500,100,100]
]) {
  const result = run(n);
  assert.deepEqual([result.full.complete,result.mixed.complete], [fromStart,mixed]);
  assert.deepEqual(run(n),result);
}
for (const seed of [0,100,200]) {
  const previous = {full:0, mixed:0};
  for (const budget of [0,25,100,250,1000,2500]) {
    const sample=run(budget,seed);
    for (const name of ["full","mixed"]) {
      const group=sample[name];
      assert(group.complete >= previous[name]);
      assert(group.complete <= group.firstWin && group.firstWin<=sample.count);
      assert(group.learned.every(n=>n>=group.complete && n<=sample.count));
      previous[name]=group.complete;
    }
  }
}
console.log("Practice results agree with the lesson. Three seed groups checked.");
