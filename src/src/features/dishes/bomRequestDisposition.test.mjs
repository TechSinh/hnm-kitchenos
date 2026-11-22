import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { canDiscardFailedBomRequest } from './bomRequestDisposition.mjs';

test('only an initial definite database rejection permits discarding a request', () => {
  for (const code of ['P0001', '42501', '23505', '22003']) {
    assert.equal(canDiscardFailedBomRequest({ code }, false), true, code);
    assert.equal(canDiscardFailedBomRequest({ code }, true), false, code);
  }
});

test('transport, unknown and gateway errors never permit discarding a request', () => {
  for (const error of [null, new Error('network'), {}, { code: 'PGRST301' }, { code: '08006' }, { code: 23505 }]) {
    assert.equal(canDiscardFailedBomRequest(error, false), false);
    assert.equal(canDiscardFailedBomRequest(error, true), false);
  }
});
