import { test } from "node:test";
import assert from "node:assert/strict";
import { findNumbers, isConfusable } from "./numberWords";

function tokenize(text: string): string[] {
  return text.toLowerCase().split(/\s+/);
}

test("parses plain digits", () => {
  const [n] = findNumbers(tokenize("50 bags"));
  assert.equal(n.value, 50);
});

test("parses English number words", () => {
  const [n] = findNumbers(tokenize("fifty bags"));
  assert.equal(n.value, 50);
});

test("composes English tens + units", () => {
  const [n] = findNumbers(tokenize("twenty five bags"));
  assert.equal(n.value, 25);
});

test("composes hundred multiplier", () => {
  const [n] = findNumbers(tokenize("two hundred bags"));
  assert.equal(n.value, 200);
});

test("parses romanized Hindi number words", () => {
  const [n] = findNumbers(tokenize("pachaas cement bags"));
  assert.equal(n.value, 50);
});

test("parses romanized Tamil number words", () => {
  const [n] = findNumbers(tokenize("muppathu bags"));
  assert.equal(n.value, 30);
});

test("parses romanized Telugu number words", () => {
  const [n] = findNumbers(tokenize("iravai bags"));
  assert.equal(n.value, 20);
});

test("finds multiple numbers in order", () => {
  const nums = findNumbers(tokenize("received 50 used 30"));
  assert.equal(nums.length, 2);
  assert.equal(nums[0].value, 50);
  assert.equal(nums[1].value, 30);
});

test("identifies commonly confused number pairs", () => {
  assert.equal(isConfusable(15), true);
  assert.equal(isConfusable(50), true);
  assert.equal(isConfusable(13), true);
  assert.equal(isConfusable(30), true);
  assert.equal(isConfusable(12), false);
});
