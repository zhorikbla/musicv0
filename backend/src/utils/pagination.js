import { z } from 'zod';

const cursorSchema = z.tuple([z.iso.datetime(), z.uuid()]);

export const paginationFields = {
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(128).regex(/^[A-Za-z0-9_-]+$/).transform((value, context) => {
    let parsed;
    try {
      parsed = cursorSchema.safeParse(JSON.parse(Buffer.from(value, 'base64url').toString('utf8')));
    } catch {
      // An invalid JSON cursor is handled in the same way as invalid cursor fields.
    }
    if (!parsed?.success) {
      context.addIssue({ code: 'custom', message: 'Некорректный курсор' });
      return z.NEVER;
    }
    return parsed.data;
  }).optional(),
};

export function afterCursor(cursor, timeField, idField) {
  if (!cursor) return {};
  const [timestamp, id] = cursor;
  const date = new Date(timestamp);
  return {
    OR: [
      { [timeField]: { lt: date } },
      { [timeField]: date, [idField]: { lt: id } },
    ],
  };
}

export function paginate(rows, limit, timeField, idField, serialize) {
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const nextCursor = hasMore
    ? Buffer.from(JSON.stringify([last[timeField], last[idField]])).toString('base64url')
    : null;
  return { data: items.map(serialize), page: { nextCursor, hasMore } };
}
