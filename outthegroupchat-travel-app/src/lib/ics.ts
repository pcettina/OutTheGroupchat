/**
 * RFC 5545 (iCalendar) primitives.
 *
 * These helpers live here rather than in the route file because Next.js 14's
 * typed-routes check constrains an App Router `route.ts` to exporting ONLY the
 * HTTP handlers plus a fixed set of config symbols. Any extra export fails
 * `next build` (though not `tsc --noEmit`, since the constraint lives in the
 * generated `.next/types`).
 */

/**
 * Format a Date as an iCalendar UTC timestamp in basic format: yyyyMMddTHHmmssZ.
 * Always emits UTC ("Z" suffix) regardless of the host's local timezone.
 */
export function toIcsUtc(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}` +
    'T' +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}` +
    'Z'
  );
}

/**
 * Escape a string for use in an iCalendar TEXT value per RFC 5545 §3.3.11.
 * Backslash, semicolon and comma are backslash-escaped; newlines become "\n".
 */
export function escapeIcsText(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n/g, '\\n')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\n');
}

/**
 * Fold a content line to a maximum of 75 octets per RFC 5545 §3.1.
 * Continuation lines are prefixed with a single space. Folding is octet-aware
 * (UTF-8), never splitting a multi-byte character across a fold boundary.
 */
export function foldLine(line: string): string {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) {
    return line;
  }

  const chunks: string[] = [];
  let start = 0;
  // First line allows 75 octets; continuation lines allow 74 (1 octet is the
  // leading space that marks the fold).
  let limit = 75;
  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length);
    // Back off so we never cut in the middle of a UTF-8 continuation byte
    // (0x80-0xBF are continuation bytes).
    if (end < bytes.length) {
      while (end > start && (bytes[end] & 0xc0) === 0x80) {
        end--;
      }
    }
    chunks.push(bytes.subarray(start, end).toString('utf8'));
    start = end;
    limit = 74;
  }

  return chunks.join('\r\n ');
}
