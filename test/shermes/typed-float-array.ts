/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// RUN: %shermes -typed -parse-ts -O -verify-ir -exec %s | %FileCheck --match-full-lines %s
// RUN: %hermes -typed -parse-ts -O -verify-ir %s | %FileCheck --match-full-lines %s

function write32(a: Float32Array, value: number): number {
  a[0] = value;
  return a[0] ?? 0;
}

function write64(a: Float64Array, value: number): number {
  a[0] = value;
  return a[0] ?? 0;
}

const a: Float32Array = new globalThis.Float32Array(1);
const b: Float64Array = new globalThis.Float64Array(1);
print(write32(a, 16777217), write64(b, 16777217), a.length, b.length);
// CHECK: 16777216 16777217 1 1

const wrong: any = b;
try {
  write32(wrong, 1);
  print("unexpected");
} catch (e) {
  print(e.name);
}
// CHECK-NEXT: TypeError
