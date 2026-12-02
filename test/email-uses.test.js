import assert from 'node:assert/strict';
import test from 'node:test';
import { unexpectedEmailUses } from '../src/lib/email-uses.js';

const email = 'atmobilemechanics259@gmail.com';

test('visible contact, mailto, and JSON-LD email are allowed', () => {
  const html = `
    <a href="mailto:${email}">${email}</a>
    <p>Email ${email} anytime.</p>
    <script type="application/ld+json">{"email":"${email}"}</script>
  `;
  assert.deepEqual(unexpectedEmailUses(html, email, { recipient: 'nero.industries.it@gmail.com' }), []);
});

test('a form endpoint using the public inbox is rejected until that inbox is the configured recipient', () => {
  const html = `<form action="https://formsubmit.co/${email}"><input name="_replyto" value="${email}"></form>`;
  const issues = unexpectedEmailUses(html, email, { recipient: 'nero.industries.it@gmail.com' });
  assert.equal(issues.length, 2);
});

test('the form action is allowed after handoff sets the recipient to the public email', () => {
  const html = `<form action="https://formsubmit.co/${email}"><p>${email}</p></form>`;
  assert.deepEqual(unexpectedEmailUses(html, email, { recipient: email }), []);
});
