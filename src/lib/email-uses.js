// Flags uses of the public contact address that are not a visible/contact use.
// A form action is allowed only when form.recipient was intentionally set to that
// same address (the handoff). Until then, the address must not be an endpoint.

const NEEDLE = 'atmobilemechanics259';

function allowedContext(before, { recipient, email }) {
  if (/mailto:$/i.test(before)) return true;
  if (/"email"\s*:\s*"$/i.test(before)) return true;
  if (
    recipient &&
    email &&
    recipient.toLowerCase() === email.toLowerCase() &&
    /action="https:\/\/formsubmit\.co\/$/i.test(before)
  ) {
    return true;
  }
  const lastGt = before.lastIndexOf('>');
  const lastLt = before.lastIndexOf('<');
  if (lastGt > lastLt && !/(?:href|action|value|content|src|data-[\w-]*)\s*=\s*"[^"]*$/i.test(before)) {
    return true;
  }
  return false;
}

export function unexpectedEmailUses(html, email, { recipient = '' } = {}) {
  const source = String(html)
    .replaceAll('&#64;', '@')
    .replaceAll('&amp;', '&');
  const needle = email && source.toLowerCase().includes(email.toLowerCase()) ? email : NEEDLE;
  const issues = [];
  const haystack = source.toLowerCase();
  const look = needle.toLowerCase();
  let from = 0;
  while (from < haystack.length) {
    const at = haystack.indexOf(look, from);
    if (at === -1) break;
    const before = source.slice(Math.max(0, at - 220), at);
    if (!allowedContext(before, { recipient, email })) {
      issues.push(`${before.slice(-80)}«${needle}»`);
    }
    from = at + look.length;
  }
  return issues;
}
