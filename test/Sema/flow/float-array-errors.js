/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// RUN: not %shermes -typed -dump-sema %s 2>&1 | %FileCheck %s

function incompatible(a: Float32Array, b: Float64Array, xs: number[]): void {
  // CHECK: :[[@LINE+1]]:{{[0-9]+}}: error: {{.*}}incompatible{{.*}}
  const correctWidth: Float32Array = b;
  // CHECK: :[[@LINE+1]]:{{[0-9]+}}: error: {{.*}}incompatible{{.*}}
  const nativeView: Float32Array = xs;
  // CHECK: :[[@LINE+1]]:{{[0-9]+}}: error: ft: float array index must be a number
  print(a["0"]);
  // CHECK: :[[@LINE+1]]:{{[0-9]+}}: error: ft: float array length is readonly
  a.length = 0;
  // CHECK: :[[@LINE+1]]:{{[0-9]+}}: error: {{.*}}incompatible{{.*}}
  a[0] = "0";
}
