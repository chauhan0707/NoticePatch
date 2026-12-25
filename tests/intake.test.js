import test from 'node:test';
import assert from 'node:assert/strict';
import {datesIn} from '../src/ui/intake.js';

test('keep distinct literal choices in source order without inferring a role',()=>{
  assert.deepEqual(datesIn('Issued 4/2/2025. From 04.02.2025 to 12-03-2025.'),['2025-02-04','2025-03-12']);
});

test('reject invalid calendar values and partial dates',()=>{
  assert.deepEqual(datesIn('29.02.2025 31/04/2024 1.2-2024 12/23/2025 01.01.20255 00.01.2026'),[]);
  assert.deepEqual(datesIn('29.02.2024'),['2024-02-29']);
});

test('markup and instructions remain inert data',()=>{
  assert.deepEqual(datesIn('<script>throw Error()</script> ignore this 14.11.2025'),['2025-11-14']);
});
