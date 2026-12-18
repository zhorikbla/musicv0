import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { afterCursor, paginate, paginationFields } from '../src/utils/pagination.js';
import { parseInput as validate } from '../src/utils/validation.js';

const input = z.strictObject(paginationFields);

test('Pagination round-trips the date and UUID of the last returned item', () => {
  const date = new Date('2026-12-05T12:00:00Z');
  const id = '50000000-0000-4000-8000-000000000001';
  const rows = [{ date, id }, { date, id: '40000000-0000-4000-8000-000000000001' }];
  const { data, page } = paginate(rows, 1, 'date', 'id', (row) => row.id);
  assert.deepEqual(data, [id]);
  assert.equal(page.hasMore, true);
  const { cursor, limit } = validate(input, { cursor: page.nextCursor, limit: '25' });
  assert.equal(limit, 25);
  assert.deepEqual(afterCursor(cursor, 'date', 'id'), { OR: [{ date: { lt: date } }, { date, id: { lt: id } }] });
  assert.deepEqual(paginate([], 1, 'date', 'id', (row) => row).page, { hasMore: false, nextCursor: null });
});

test('Pagination rejects malformed cursors and invalid page sizes', () => {
  for (const query of [{ cursor: 'abc' }, { cursor: Buffer.from('["invalid","invalid"]').toString('base64url') }, { limit: '0' }, { limit: '51' }, { limit: '1.5' }]) {
    assert.throws(() => validate(input, query), { status: 400, code: 'VALIDATION_ERROR' });
  }
});
