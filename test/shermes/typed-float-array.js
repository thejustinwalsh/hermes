/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// RUN: %shermes -typed -O0 -verify-ir -Wx,-Xhermes-internal-test-methods -exec %s | %FileCheck --match-full-lines %s
// RUN: %shermes -typed -O -verify-ir -Wx,-Xhermes-internal-test-methods -exec %s | %FileCheck --match-full-lines %s
// RUN: %shermes -typed -O -verify-ir -dump-ir %s | %FileCheck %s --check-prefix=IR
// IR-DAG: CallBuiltinInst {{.*}}[HermesBuiltin.checkedFloatArrayCast]
// IR-DAG: CallBuiltinInst {{.*}}[HermesBuiltin.floatArrayLoad]
// IR-DAG: CallBuiltinInst {{.*}}[HermesBuiltin.floatArrayStore]

// RUN: %hermes -typed -O -verify-ir -Xhermes-internal-test-methods %s | %FileCheck --match-full-lines %s

function first32(x: Float32Array): number | void {
  return x[0];
}

function first64(x: Float64Array): number | void {
  return x[0];
}

function store32(x: Float32Array, i: number, n: number): void {
  x[i] = n;
}

function store64(x: Float64Array, i: number, n: number): void {
  x[i] = n;
}

function check32(x: any): Float32Array {
  return (x: Float32Array);
}

function check64(x: any): Float64Array {
  const arr: Float64Array = x;
  return arr;
}

function length32(x: Float32Array): number {
  return x.length;
}

function either(x: Float32Array | Float64Array): number | void {
  return x[0];
}

// Discard the argument on purpose. Foreign calls must check before the body.
function checkEntry(x: Float32Array): void {
  print("entered");
}

function optional(x?: Float32Array): void {
  print(x != null);
}

function checkDefault(x: Float32Array = new globalThis.Float32Array(1)): number {
  return x.length;
}

function checkThis(this: Float32Array): void {
  print(this.length);
}

function reject(fn: any, ...args: any[]): void {
  try {
    fn(...args);
    print("unexpected");
  } catch (e) {
    print(e.name);
  }
}

const f32: Float32Array = new globalThis.Float32Array(2);
const f64: Float64Array = new globalThis.Float64Array(1);
store32(f32, 0, 16777217);
store64(f64, 0, 16777217);
print(first32(f32), first64(f64), either(f32), either(f64));
// CHECK: 16777216 16777217 16777216 16777217

print(length32(f32), check32(f32) === f32, check64(f64) === f64);
// CHECK-NEXT: 2 true true

store32(f32, 1, -0);
print(1 / (f32[1] ?? 1), f32[-0], f32[2], f32[-1], f32[0.5], f32[NaN]);
// CHECK-NEXT: -Infinity 16777216 undefined undefined undefined undefined

store32(f32, 200, 5);
store32(f32, -1, 9);
print(length32(f32), f32[0]);
// CHECK-NEXT: 2 16777216

const untypedEntry: any = checkEntry;
const fake: any = globalThis.Object.create(globalThis.Float32Array.prototype);
const proxy: any = new Proxy(f32, {});
const jsArray: any = globalThis.Array.of(4);
reject(untypedEntry, f64);
reject(untypedEntry, jsArray);
reject(untypedEntry, [4]);
reject(untypedEntry, fake);
reject(untypedEntry, proxy);
reject(untypedEntry, {});
reject(check32, f64);
reject(check64, f32);
reject(store32, f32, "0", 5);
reject(store32, f32, 0, "5");
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError
// CHECK-NEXT: TypeError

optional();
const untypedOptional: any = optional;
untypedOptional(f32);
reject(untypedOptional, f64);
print(checkDefault());
// CHECK-NEXT: false
// CHECK-NEXT: true
// CHECK-NEXT: TypeError
// CHECK-NEXT: 1

const untypedThis: any = checkThis;
untypedThis.call(f32);
reject(() => untypedThis.call(fake));
// CHECK-NEXT: 2
// CHECK-NEXT: TypeError

// The brand survives a mutated prototype. The standard length getter remains
// a dynamic property, and typed code checks its result.
globalThis.Object.defineProperty(f32, "length", {value: 7, configurable: true});
print(length32(f32), first32(f32));
// CHECK-NEXT: 7 16777216
globalThis.Object.defineProperty(f32, "length", {value: "wrong"});
reject(length32, f32);
// CHECK-NEXT: TypeError
delete (f32: any).length;

HermesInternal.detachArrayBuffer((f32: any).buffer);
store32(f32, 0, 8);
print(length32(f32), first32(f32));
// CHECK-NEXT: 0 undefined

// Detachment can happen while computing the index, after reading the receiver.
function detachAndIndex(x: any): number {
  HermesInternal.detachArrayBuffer(x.buffer);
  return 0;
}
print(f64[detachAndIndex(f64)]);
// CHECK-NEXT: undefined

// A subarray uses its byte offset, and arbitrary payload NaNs stay numbers.
const buffer: any = new globalThis.ArrayBuffer(12);
const bits: any = new globalThis.Uint32Array(buffer);
bits[1] = 0x7fc12345;
const view: Float32Array = new globalThis.Float32Array(buffer, 4, 1);
print(globalThis.Number.isNaN(first32(view)));
store32(view, 0, 1.5);
print(bits[0], bits[1], bits[2]);
// CHECK-NEXT: true
// CHECK-NEXT: 0 1069547520 0

function mixedWithString(x: Float32Array | string): void {
  print(typeof x);
}
mixedWithString("label");
mixedWithString(view);
reject(mixedWithString, f64);
// CHECK-NEXT: string
// CHECK-NEXT: object
// CHECK-NEXT: TypeError

// A foreign function can flow through a broad callable check, so check the
// exact array brand when its result enters the typed expression.
function throughCallback(cb: () => Float32Array): Float32Array {
  return cb();
}
const foreignSupplier: any = (): any => f64;
print(throughCallback((): Float32Array => f32) === f32);
reject(throughCallback, foreignSupplier);
// CHECK-NEXT: true
// CHECK-NEXT: TypeError
