/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// RUN: %shermes -O -g0 -fcheck-native-stack -verify-ir -emit-c -o - %s | %FileCheck %s --check-prefix=C
// RUN: %shermes -O0 -emit-c -o - %s | %FileCheck %s --check-prefix=FULL
// RUN: %shermes -O -g2 -emit-c -o - %s | %FileCheck %s --check-prefix=FULL
// RUN: %shermes -O -Xsmall-c -emit-c -o - %s | %FileCheck %s --check-prefix=FULL
// RUN: %shermes -O -verify-ir -exec %s | %FileCheck %s --match-full-lines
// RUN: %shermes -O0 -verify-ir -exec %s | %FileCheck %s --match-full-lines
// RUN: %hermes -O %s | %FileCheck %s --match-full-lines

// FULL-NOT: SHLegacyValue receiver = shr->stackPointer
// C-LABEL: _identity(SHRuntime *shr) {
// C: _sh_check_native_stack_overflow_inline(
// C: #ifndef HERMES_ENABLE_DEBUGGER
// C: _sh_ljs_is_undefined(shr->stackPointer[
// C-SAME: _sh_check_available_stack
// C: return receiver;
// C: #endif
// C: _sh_enter(
// C-LABEL: _field(SHRuntime *shr) {
// C: _sh_check_available_stack
// C: _sh_ljs_is_object(receiver)
// C: get_read_prop_cache(shr->units[unit_index]) + [[IC:[0-9]+]]
// C: ic->clazz ==
// C: return _sh_prload_inline(
// C: _sh_enter(
// C: get_read_prop_cache(shUnit) + [[IC]]);
// C-LABEL: _effect(SHRuntime *shr) {
// C-NOT: SHLegacyValue receiver = shr->stackPointer
// C: _sh_enter(

class C {
  identity(x) { return this; }
  field() { return this.x; }
  effect() { this.x++; return this; }
}

var c = new C();
c.x = 3;
print(c.identity() === c, c.field(), c.effect().field());
// CHECK: true 3 4
var identity = c.identity;
print(identity() === undefined, identity.call(null), identity.call(42));
// CHECK: true null 42
try { new identity(); } catch (e) { print(e instanceof TypeError); }
// CHECK: true
function strict() { 'use strict'; return this; }
print(new strict() instanceof strict);
// CHECK: true
function loose() { return this; }
print(typeof loose.call(1));
// CHECK: object

// The target is read before evaluating the argument, even when the
// argument mutates it, collects, or throws.
function change() {
  c.identity = function() { return 'other'; };
  gc();
}
print(c.identity(change()) === c, c.identity());
// CHECK: true other
function fail() { throw 27; }
try { identity(fail()); } catch (e) { print(e); }
// CHECK: 27

// Exercise misses, the same slot after GC, and late property shadowing.
c.x = {value: 7};
print(c.field().value);
gc();
print(c.field().value);
// CHECK: 7
// CHECK-NEXT: 7
C.prototype.x = 9;
delete c.x;
print(c.field());
c.x = 11;
print(c.field());
// CHECK: 9
// CHECK-NEXT: 11
var seen = 0;
Object.defineProperty(c, 'x', {
  get() { gc(); if (++seen === 2) throw 31; return 13; }
});
print(c.field());
try { c.field(); } catch (e) { print(e, seen); }
// CHECK: 13
// CHECK-NEXT: 31 2
var proxy = new Proxy(c, {
  get(target, name) { return name === 'x' ? 17 : target[name]; }
});
print(proxy.field());
try { c.field.call(null); } catch (e) { print(e instanceof TypeError); }
// CHECK: 17
// CHECK-NEXT: true
