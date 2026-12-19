import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventLinkSchema, httpUrlSchema, mediaPathSchema } from '../src/utils/validation.js';

test('Security: media paths remain within the static media directory', () => {
  assert.ok(mediaPathSchema.safeParse('/media/posts/images/demo-post.svg').success);
  for (const value of ['../secret','/media/../secret','/media/%2e%2e/secret','/media//secret','/media/a?x=1']) assert.equal(mediaPathSchema.safeParse(value).success,false);
});
test('Security: external links allow HTTP(S) only and internal event links are constrained', () => {
  for (const value of ['https://example.com/a','http://example.com']) assert.ok(httpUrlSchema.safeParse(value).success);
  for (const value of ['javascript:alert(1)','file:///tmp/a','data:text/plain,test','https://user:pass@example.com','not a URL']) assert.equal(httpUrlSchema.safeParse(value).success,false);
  assert.ok(eventLinkSchema.safeParse('/events/echotypes-fabula').success);
  assert.equal(eventLinkSchema.safeParse('//example.com').success,false);
});
