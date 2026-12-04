// What may never appear in a log when a protobuf message is printed. The rules live next to the
// generated definitions, not inside them: `buf generate` cleans the `definitions` directory.
//
// The aim is to keep what reveals a user's private information out of a log, and to leave everything
// else readable, as an unreadable log is useless for debugging. Hidden are:
// - secrets: passphrase, PIN, seed words, entropy, private keys, credentials, THP pairing secrets,
// - keys and what is derived from them: public keys, xpubs, addresses, recipients, derivation paths,
// - amounts and balances held by the user,
// - transaction identifiers, scripts, signatures and proofs, which tie a log to the chain,
// - the identity of the device and of the host, including the certificates of the device,
// - blocks of data, as they can embed any of the above,
// - text that is not part of what the user signs, such as the key of `CipherKeyValue` and the memos of a
//   payment request, which the trading partner signs and into which Suite writes the amounts of a trade.
// Free-form text that the user signs, such as `message`, fee parameters and public protocol values stay
// visible: an exception to the confidential list of AGENTS.md that `skills/protobuf-redaction/SKILL.md`
// explains.
//
// The policy is applied to a plain object and the name of the message, without any schema. That makes
// it usable wherever a message is logged, but it also means that a nested object has no name: only the
// top-level message is known, so only a whole message is matched by name. Every field is matched by its
// own name, at any depth, and a field that holds a whole nested message is redacted as a whole.
//
// Two layers apply:
// 1. The whole message is replaced (`REDACTED_MESSAGE_PATTERNS`).
// 2. A field is replaced by its name, at any depth and in any message (`REDACTED_FIELD_NAMES`,
//    `REDACTED_FIELD_NAME_PATTERNS`). A name is never scoped to one message: a field that is sensitive
//    in one message is sensitive in every message, and this is what catches new firmware messages
//    without anyone touching this file. It never applies to booleans, so `passphrase_protection: true`
//    stays visible.
//
// Match a field name exactly or at a `_` boundary. A substring match would redact `network_passphrase`,
// a public Stellar network id, together with `passphrase`, and it would redact enum fields such as
// `address_type`, which the name rules cannot tell apart from strings.
//
// `redactMessage.test.ts` checks this policy against the generated definitions, so a firmware field whose
// name looks sensitive cannot be added without a decision.

export const REDACTED_PLACEHOLDER = '(redacted...)';

// Messages that are hidden as a whole. They are either not used with real wallets, or carry little
// besides what has to be hidden.
export const REDACTED_MESSAGE_PATTERNS: readonly RegExp[] = [
    // The identity of the device: device id, label, session id and the rest of what describes it.
    /^Features$/,
    // Seed material and its entropy.
    /^(LoadDevice|Entropy|EntropyAck|EntropyRequest)$/,
    // Not supported by Suite, and full of keys, key images and amounts.
    /^(Debug)?Monero/,
    // Synchronization keys and identity proofs.
    /^Evolu/,
    // THP pairing transcript: credentials, codes, tags and the keys exchanged to verify them.
    /^Thp(CodeEntry|QrCode|Nfc|Credential)/,
    // The certificate chain of the device, unique to each device (with its serial number on T3W1 and
    // newer), and its signatures. Matched as messages, as `AuthenticityProofSizes` uses the same field
    // names for sizes.
    /^AuthenticityProof(Chunk)?$/,
    // The site and the user name that the password manager shows as the key, next to the secret value.
    /^CipherKeyValue$/,
    // Tron transactions: the reference block and the timestamp of the header pin a transaction on
    // chain. The fields of a contract call are hidden by name as well.
    /^Tron(SignTx|TriggerSmartContract)/,
];

// Names hidden wherever they appear, at any depth: an exact name for a field that occurs once, a
// pattern (`REDACTED_FIELD_NAME_PATTERNS`) for a family of names.
export const REDACTED_FIELD_NAMES: ReadonlySet<string> = new Set([
    // Secrets.
    'passphrase',
    'pin',
    // Public keys, account identifiers and what is derived from them.
    'xpub',
    'descriptor',
    'root_fingerprint',
    'node',
    'nodes',
    'chain_code',
    'pub_key',
    'pubkey',
    'pubkeys',
    'signers',
    'signer_key',
    // The part of a Cardano pointer address that locates the stake registration of the user on chain.
    'certificate_pointer',
    // Device and host identity.
    'session_id',
    'label',
    'mac',
    'addr',
    'serial_number',
    'host_name',
    // The login that is signed in with.
    'identity',
    // Recipients: the Ethereum `to` and the addresses of `access_list`.
    'to',
    'access_list',
    // EIP-7702 authorizations: the delegate of a request, and the signed tuple of the response, from
    // which the address of the signer can be recovered.
    'auth7702',
    'auth7702_list',
    // Stellar memos that are identifiers rather than text: the `memo_id` that an exchange assigns to a
    // customer, and the `memo_hash`, which for a refund is the hash of the refunded transaction.
    'memo_id',
    'memo_hash',
    // Payment request memos that Suite writes, such as the amounts of a sell, and Nostr tag arguments,
    // which hold the keys of other users.
    'text_memo',
    'text_details_memo',
    'extra',
    // Votes for Tron representatives, whose counts add up to the staked balance.
    'votes',
    // Transaction identifiers, scripts, raw transactions and signatures.
    'prev_hash',
    'tx_hash',
    'orig_hash',
    'script_sig',
    'script_pubkey',
    'witness',
    'serialized_tx',
    'cvote_registration_signature',
    // Arguments of a Soroban contract call, which embed the addresses and amounts of the call.
    'args',
    'constructor_args',
    // Opaque blobs, such as a firmware image, that are too large to be worth printing, and the image
    // that the user chose for the homescreen.
    'payload',
    'homescreen',
    // Derivation paths. `address_n` is matched by a pattern. A path that is not a derivation path, like
    // the `member_path` of the typed data, has a name of its own and stays readable.
    'path',
    'key_path',
    'signing_path',
    'staking_path',
    'staking_key_path',
    // Amounts whose name says what is sent. The rest are matched by a pattern.
    'send_max',
    'deposit',
    'total_collateral',
]);

export const REDACTED_FIELD_NAME_PATTERNS: readonly RegExp[] = [
    // Derivation paths: `address_n`, `address_n_staking`.
    /^address_n/,
    // Addresses: `address`, `owner_address`, `payment_address`.
    /(^|_)address$/,
    // Accounts: `source_account`, `reward_account`.
    /(^|_)account$/,
    // Recipients: `destination`, `destination_tag`, `destination_min`.
    /^destination(_|$)/,
    // Proofs of ownership: `ownership_id`, `ownership_ids`, `ownership_proof`.
    /^ownership(_|$)/,
    // Blocks of data: `data`, `extra_data`, `op_return_data`, `data_chunk`, `data_initial_chunk`. They
    // can embed any address or amount, like the call data of a transaction. Their sizes, such as
    // `data_length`, stay readable.
    /(^|_)data(_initial)?(_chunk)?$/,
    // Signatures and their parts: `signature`, `signatures`, `signature_r`. It also hides the harmless
    // `signature_index`, which is not worth a rule of its own.
    /^signatures?(_|$)/,
    /(^|_)public_key$/,
    // Cardano hashes that make up an address: `staking_key_hash`, `script_hash`, `script_payment_hash`.
    /(^|_)(key|script)_hash$/,
    /^script_(payment|staking)_hash$/,
    /(^|_)(private|session|enc|spend|watch)_key$/,
    /(^|_)credentials?$/,
    /(^|_)secret(_|$)/,
    // `entropy`, `prev_entropy`, `entropy_commitment`.
    /(^|_)entropy(_|$)/,
    // `mnemonic`, `mnemonics`, but not the `mnemonic_type` enum. `mnemonic_secret` is a secret.
    /^mnemonics?$/,
    // Seed words: `word`, `reset_word`, `recovery_fake_word`. Not `word_count` or `reset_word_pos`.
    /(^|_)word$/,
    // Amounts and values: `amount`, `send_amount`, `value`, `call_value`, but not the `amount_unit` enum.
    // Also the value of the encrypted data of the user, and of the typed data that is signed.
    /(^|_)(amount|value)$/,
    // Balances: `balance`, `starting_balance`, `balance_id`.
    /(^|_)balance(_|$)/,
];
