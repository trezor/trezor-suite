---
name: protobuf-redaction
description: Keeping confidential data out of logged protobuf messages. Use when regenerating protobuf definitions (`update:protobuf`), reviewing a firmware message or field that was added or changed, editing the redaction policy (`packages/protobuf/src/redactionPolicy.ts`), or logging a message sent to or received from a device.
---

# Protobuf redaction

Log message payloads through `redactMessage(messageName, data)` from `@trezor/protobuf`, never raw. It
returns a copy with the confidential parts replaced by `(redacted...)` and never modifies the payload,
which is the object sent to the device. What counts as confidential is in
[Confidential data](../../AGENTS.md#confidential-data) of `AGENTS.md`.

The policy is a denylist of names. A field it does not know is logged in the clear, and only a review can
tell that a new field is sensitive. When the definitions change, that review is yours.

## What is hidden and what is not

- **Hidden:** secrets (passphrase, PIN, seed words, entropy, private keys, credentials, THP pairing
  secrets), keys and what derives from them (public keys, xpubs, descriptors, addresses, recipients,
  derivation paths), amounts, values and balances, transaction identifiers, scripts and signatures, the
  identity of the device and of the host (including its certificates), and blocks of data (`data`,
  `extra_data`, ...), because they can embed any of the above. So is text that is not part of what the
  user signs: the key of `CipherKeyValue`, which the password manager fills with a site and a user name,
  and the memos of a payment request, which the trading partner signs and into which Suite writes the
  amounts of a trade.
- **Visible on purpose:** free-form text that the user signs (`message`, `content`, transaction memos),
  fee and gas parameters, public protocol values, sizes, counts, booleans and enums. `AGENTS.md` lists
  fees and free-form user text as confidential; a device message keeps them because a signing bug cannot
  be read without the fee and the text that was signed, and both are part of what the user signs. That
  is the only exception: do not widen it to amounts or balances, or to text that the user does not sign,
  and do not "restore" it by hiding fees without changing `redactMessage.test.ts` and this file. A Tron
  transaction is hidden as a whole, its fee limit and memo included, as its header pins it on chain.
- The debug link is emulator and test-firmware only, so it is not hidden as a whole, including the
  pairing codes of `DebugLinkPairingInfo`, which no production device sends.

When unsure, hide the field. A hidden field costs a line in a log, a leaked one cannot be taken back.

## When the definitions change

1. **Read what changed.** `yarn workspace @trezor/protobuf update:protobuf [branch]` clones trezor-firmware
   next to the repository (`../trezor-firmware-probuf-update`), wipes and regenerates
   `packages/protobuf/src/definitions`, and moves `messages-thp_types.ts` into
   `packages/protocol/src/protocol-thp/messages/protobufTypes.ts`. Read the diff of the `messages-*.ts`
   files (the `*_pb.js` files are encoded) for added, removed and changed messages and fields. The debug
   link has no `messages-debug.ts`, so read the diff of its `.proto` in the firmware instead. Read the
   comment of a new field in the firmware `.proto`, as a name can mislead: a field called `data` or
   `value` may hold an address.
2. **Decide for each added or changed field** whether it holds anything from the hidden list.
3. **Put the rule where it reaches the field.** `redactMessage` has no schema: only the whole message and
   every field name are known, at any depth.

    | The rule hides                                      | Put it in                                                    |
    | --------------------------------------------------- | ------------------------------------------------------------ |
    | a whole message                                     | `REDACTED_MESSAGE_PATTERNS`                                  |
    | a field, in whichever message and at whatever depth | `REDACTED_FIELD_NAMES`, or `REDACTED_FIELD_NAME_PATTERNS`    |
    | a nested value that no name describes               | the name of the field that holds it, which replaces it whole |

    A name is never scoped to one message: hiding `to` hides every `to`. That is the point — the same
    field name in next year's firmware is sensitive for the same reason. Before choosing a bare word,
    check the other uses in `packages/protobuf/src/definitions`.

4. **Match names exactly or at a `_` boundary,** like `/(^|_)word$/`, never as a substring. A substring
   hides `network_passphrase` together with `passphrase`. Booleans are never replaced. Enums cannot be told
   from strings at runtime, so a name rule must not match one (`address_type`, `amount_unit`).
5. **Run the guard.** `yarn workspace @trezor/protobuf test:unit --coverage=0 src/redactMessage.test.ts`
   probes every wire message through the real function and lists each field that looks sensitive and is
   not hidden. Hide it, or add it to `REVIEWED_NON_SENSITIVE_FIELDS` in the test under a comment that says
   why it is safe. A reviewed entry that is hidden by now, or is gone from the schema, fails as stale.
6. **Know what the guard cannot see.** It flags names that match `SENSITIVE_NAME_HINT`, so a sensitive
   field with an innocuous name passes: `NostrSignEvent.content` and the pairing codes of
   `DebugLinkPairingInfo` are that case. The hint is a substring expression, so a short word pulls in
   unrelated names — adding `code` also flags `encoded_network`, because it contains "code" — and each of
   the flagged fields then needs a reviewed entry. Prefer a word that names the family.
7. **Add a test** to `redactMessage.test.ts` for each new rule: the field is hidden, and a neighbouring
   field that is meant to stay readable still is.
8. **Report the decisions:** list the new fields and whether each was hidden or left visible, and why.

## Changing the policy

- A removed or narrowed rule exposes data in every log. Say why in the summary.
- Prefer a pattern for a family of names (`signature*`, `destination*`) and an exact name for a single one.
  A rule is a name, never a message-scoped exception: a name that is sensitive in one message is a reason
  to read its other uses, not to scope it. Keep a message-level rule for messages that are not used with
  real wallets, or that carry little besides what has to be hidden.
- A rule that outlives its field is invisible: the guard only reports names that look sensitive, so a rule
  whose field was renamed or removed keeps passing its own test with the payload that test builds. After
  `update:protobuf`, read the whole rule list, not only the fields the guard names.
- Run the package tests and lint with `ESLINT_RULE_SET=all`, as for any TypeScript change.
