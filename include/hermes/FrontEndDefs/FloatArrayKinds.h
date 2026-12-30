/*
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

#ifndef HERMES_FRONTENDDEFS_FLOATARRAYKINDS_H
#define HERMES_FRONTENDDEFS_FLOATARRAYKINDS_H

namespace hermes {

/// The native TypedArray brands understood by the typed language.
enum FloatArrayKinds : unsigned {
  Float32ArrayKind = 1u << 0,
  Float64ArrayKind = 1u << 1,
  AllFloatArrayKinds = Float32ArrayKind | Float64ArrayKind,
};

} // namespace hermes

#endif
