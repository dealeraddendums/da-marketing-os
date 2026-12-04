// Unit tests for the trial-signup form fixes — run with: npm run test:signup-form
//
// Covers the two pure pieces of the 2026-12 signup fixes:
//   1. suggestEmail (src/lib/email-domain-suggest.ts) — "Did you mean …?" must
//      catch the common slips without ever "correcting" a plausible real
//      dealer domain.
//   2. turnstileClientMessage (src/lib/turnstile.ts) — the human-check error a
//      visitor sees must be distinguishable from field/email errors, and a
//      consumed-token retry (timeout-or-duplicate) must say what to do.
//
// Same harness as test-rsa-validation.mjs: the REAL exported functions are
// transpiled and loaded, never re-implemented here.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import Module from 'node:module'
import ts from 'typescript'

const here = path.dirname(fileURLToPath(import.meta.url))

function loadTs(relPath, stubs = {}) {
  const file = path.join(here, '..', relPath)
  const source = readFileSync(file, 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: path.basename(file),
  })
  const sandbox = new Module(relPath)
  sandbox.require = (id) => (id in stubs ? stubs[id] : Module.createRequire(file)(id))
  sandbox._compile(outputText, file)
  return sandbox.exports
}

const { suggestEmail, osaDistance } = loadTs('src/lib/email-domain-suggest.ts')
const { turnstileClientMessage } = loadTs('src/lib/turnstile.ts')

let passed = 0
let failed = 0
function check(name, actual, expected) {
  const ok = actual === expected
  if (ok) passed++
  else {
    failed++
    console.error(`✗ ${name}\n    expected: ${JSON.stringify(expected)}\n    got:      ${JSON.stringify(actual)}`)
  }
  if (ok) console.log(`✓ ${name}`)
}

// ── suggestEmail: the slips it must catch ────────────────────────────────────
check('gmial.com → gmail.com (transposition counts as ONE edit)',
  suggestEmail('jane@gmial.com'), 'jane@gmail.com')
check('gmail.con → gmail.com (TLD typo)',
  suggestEmail('jane@gmail.con'), 'jane@gmail.com')
check('gamil.com → gmail.com',
  suggestEmail('bob@gamil.com'), 'bob@gmail.com')
check('hotmail.cmo → hotmail.com',
  suggestEmail('a@hotmail.cmo'), 'a@hotmail.com')
check('yaho.com → yahoo.com',
  suggestEmail('a@yaho.com'), 'a@yahoo.com')
check('comcast.nte → comcast.net',
  suggestEmail('a@comcast.nte'), 'a@comcast.net')
check('dealersddendums.com → dealeraddendums.com (long domain, 1 edit)',
  suggestEmail('bailey@dealersddendums.com'), 'bailey@dealeraddendums.com')
check('dealeraddendms.com → dealeraddendums.com (long domain, missing letter)',
  suggestEmail('bailey@dealeraddendms.com'), 'bailey@dealeraddendums.com')
check('outlok.com → outlook.com',
  suggestEmail('a@outlok.com'), 'a@outlook.com')
check('icloud.co → icloud.com',
  suggestEmail('a@icloud.co'), 'a@icloud.com')

// ── suggestEmail: what it must leave alone ───────────────────────────────────
check('exact gmail.com → no suggestion',
  suggestEmail('jane@gmail.com'), null)
check('real dealer domain → no suggestion',
  suggestEmail('bailey@eastcoasthonda.com'), null)
check('short real domain near a common one (gmc.com) → no suggestion',
  suggestEmail('a@gmc.com'), null)
check('7-char domain two edits from a common one → no suggestion (threshold 1 under 10 chars)',
  suggestEmail('a@gnal.cm'), null)
check('empty string → null', suggestEmail(''), null)
check('not an email → null', suggestEmail('not-an-email'), null)
check('missing domain → null', suggestEmail('jane@'), null)
check('whitespace + case are normalized',
  suggestEmail('  Jane@GMIAL.COM  '), 'jane@gmail.com')
check('local part is preserved verbatim',
  suggestEmail('first.last+tag@gmial.com'), 'first.last+tag@gmail.com')

// ── osaDistance sanity (the transposition rule the thresholds depend on) ─────
check('osaDistance: transposition = 1', osaDistance('gmial', 'gmail', 2), 1)
check('osaDistance: substitution = 1', osaDistance('gmaul', 'gmail', 2), 1)
check('osaDistance: identical = 0', osaDistance('gmail', 'gmail', 2), 0)
check('osaDistance: capped early when over maxDist', osaDistance('abcdef', 'zyxwvu', 1), 2)

// ── turnstileClientMessage: distinguishable, actionable ──────────────────────
const dup = turnstileClientMessage('timeout-or-duplicate')
check('consumed/expired token names the human check and says to retry',
  /human-verification/.test(dup) && /press the button again/.test(dup), true)
const missing = turnstileClientMessage('missing-token')
check("missing token says the check hasn't completed",
  /hasn't completed/.test(missing), true)
const generic = turnstileClientMessage('invalid-input-response')
check('other failures keep the generic human-check message',
  generic, 'Could not verify you are human — please complete the challenge and try again.')
check('undefined error → generic message',
  turnstileClientMessage(undefined), 'Could not verify you are human — please complete the challenge and try again.')
const emailDomainMsg = "That email domain can't receive mail — please check the address."
check('human-check messages never collide with the email-domain gate message',
  [dup, missing, generic].includes(emailDomainMsg), false)

console.log(`\n${passed}/${passed + failed} checks passed`)
process.exit(failed ? 1 : 0)
