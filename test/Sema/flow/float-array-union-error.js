/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// RUN: not %shermes -typed -dump-ir %s 2>&1 | %FileCheck %s

// The existing refined-object cast accepts objects without distinguishing the
// class. Do not use it as a fallback arm of a checked float array union.
function accepts(x: Float32Array | number[]): void {}
// CHECK: error: ft: unsupported arm in checked float array union

const call: any = accepts;
call(new globalThis.Float64Array(1));


// CHECK: error: ft: unsupported arm in checked float array union
function literalArm(x: Float32Array | 42): void {}
// CHECK: error: ft: unsupported arm in checked float array union
function integerArm(x: Float32Array | i32): void {}
const literalCall: any = literalArm;
const integerCall: any = integerArm;
literalCall(41);
integerCall(0.5);
