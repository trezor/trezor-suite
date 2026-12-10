import {
    type AnyDesc,
    type DescEnum,
    type DescField,
    type DescFile,
    type DescMessage,
    ScalarType,
} from '@bufbuild/protobuf';
import { readdirSync } from 'fs';
import { join } from 'path';

import { redactMessage } from './redactMessage';
import { REDACTED_PLACEHOLDER } from './redactionPolicy';

describe('redactMessage', () => {
    describe('secrets', () => {
        it('redacts present secret values and keeps absent ones absent', () => {
            expect(redactMessage('PassphraseAck', { passphrase: 'correct horse' })).toEqual({
                passphrase: REDACTED_PLACEHOLDER,
            });
            expect(redactMessage('PinMatrixAck', { pin: '123' })).toEqual({
                pin: REDACTED_PLACEHOLDER,
            });
            expect(redactMessage('WordAck', { word: 'abandon' })).toEqual({
                word: REDACTED_PLACEHOLDER,
            });

            // The device asking for the passphrase on its own screen leaves nothing to hide.
            expect(redactMessage('PassphraseAck', { passphrase: null })).toEqual({
                passphrase: null,
            });
            expect(redactMessage('PassphraseAck', {})).toEqual({});
        });

        it('keeps the debug link readable, except for the secrets it carries', () => {
            expect(redactMessage('DebugLinkDecision', { input: 'abc', button: 'YES' })).toEqual({
                input: 'abc',
                button: 'YES',
            });
            expect(
                redactMessage('DebugLinkState', {
                    pin: '1',
                    mnemonic_secret: 'aa',
                    reset_word: 'abandon',
                    reset_word_pos: 3,
                    mnemonic_type: 'Bip39',
                    passphrase_protection: true,
                }),
            ).toEqual({
                pin: REDACTED_PLACEHOLDER,
                mnemonic_secret: REDACTED_PLACEHOLDER,
                reset_word: REDACTED_PLACEHOLDER,
                reset_word_pos: 3,
                mnemonic_type: 'Bip39',
                passphrase_protection: true,
            });
        });

        it('redacts seed words wherever they are, but not what only counts them', () => {
            expect(
                redactMessage('NotAMessage', {
                    word: 'abandon',
                    reset_word: 'ability',
                    recovery_fake_word: 'able',
                    word_count: 12,
                    reset_word_pos: 3,
                    enforce_wordlist: true,
                }),
            ).toEqual({
                word: REDACTED_PLACEHOLDER,
                reset_word: REDACTED_PLACEHOLDER,
                recovery_fake_word: REDACTED_PLACEHOLDER,
                word_count: 12,
                reset_word_pos: 3,
                enforce_wordlist: true,
            });
        });

        it('redacts the THP hidden-wallet passphrase but keeps the flags next to it', () => {
            expect(
                redactMessage('ThpCreateNewSession', {
                    passphrase: 'hidden wallet',
                    derive_cardano: true,
                }),
            ).toEqual({ passphrase: REDACTED_PLACEHOLDER, derive_cardano: true });
            expect(redactMessage('ThpCreateNewSession', { on_device: true })).toEqual({
                on_device: true,
            });
        });

        it.each([
            ['ThpCredentialRequest', { host_static_public_key: 'aa', credential: 'bb' }],
            ['ThpCredentialResponse', { trezor_static_public_key: 'aa', credential: 'bb' }],
            ['ThpCodeEntrySecret', { secret: 'aa' }],
            ['ThpQrCodeSecret', { secret: 'aa' }],
            ['ThpCodeEntryCpaceHostTag', { cpace_host_public_key: 'aa', tag: 'bb' }],
            ['ThpNfcTagHost', { tag: 'aa' }],
            ['Features', { device_id: 'ABC', label: 'my wallet', unlocked: true }],
            ['LoadDevice', { mnemonics: ['abandon'], pin: '1', skip_checksum: true }],
            ['Entropy', { entropy: 'aa' }],
            ['EntropyAck', { entropy: 'aa' }],
            ['EntropyRequest', { entropy_commitment: 'aa', prev_entropy: 'bb' }],
            ['MoneroGetWatchKey', { address_n: [1] }],
            ['DebugMoneroDiagRequest', { data1: 'aa' }],
            ['EvoluGetNode', { proof_of_delegated_identity: 'aa' }],
            ['TronSignTx', { address_n: [44], data: 'memo', contract: { owner_address: 'aa' } }],
        ])('redacts the whole %s message', (messageName, data) => {
            expect(redactMessage(messageName, data)).toBe(REDACTED_PLACEHOLDER);
        });
    });

    describe('names that are hidden in every message', () => {
        it.each([
            'descriptor',
            'root_fingerprint',
            'serial_number',
            'addr',
            'to',
            'access_list',
            'auth7702',
            'send_max',
            'signer_key',
            'signing_path',
            'staking_key_path',
            'cvote_registration_signature',
        ])('redacts %s, whichever message carries it', fieldName => {
            expect(redactMessage('NotAMessage', { [fieldName]: 'probe', kept: 'probe' })).toEqual({
                [fieldName]: REDACTED_PLACEHOLDER,
                kept: 'probe',
            });
        });

        it('redacts a name at any depth, where a nested message has none of its own', () => {
            expect(
                redactMessage('NotAMessage', {
                    pool_owners: [{ staking_key_path: [1852, 1815, 0, 2] }],
                    transaction: { to: '0xabc', chain_id: 1 },
                }),
            ).toEqual({
                pool_owners: [{ staking_key_path: REDACTED_PLACEHOLDER }],
                transaction: { to: REDACTED_PLACEHOLDER, chain_id: 1 },
            });
        });
    });

    describe('names that are redacted in every message', () => {
        it('redacts the host name wherever it is', () => {
            expect(
                redactMessage('ThpPairingRequest', { host_name: 'laptop', app_name: 'Suite' }),
            ).toEqual({
                host_name: REDACTED_PLACEHOLDER,
                app_name: 'Suite',
            });
            expect(
                redactMessage('CardanoPoolRelayParameters', { host_name: 'relay.pool.io' }),
            ).toEqual({
                host_name: REDACTED_PLACEHOLDER,
            });
        });

        it('redacts derivation paths but not the paths that are no derivation paths', () => {
            expect(
                redactMessage('CardanoTxCertificate', {
                    path: [1852, 1815, 0],
                    type: 'STAKE_REGISTRATION',
                }),
            ).toEqual({
                path: REDACTED_PLACEHOLDER,
                type: 'STAKE_REGISTRATION',
            });
            expect(
                redactMessage('NotAMessage', { path: [44], key_path: [1852], staking_path: [2] }),
            ).toEqual({
                path: REDACTED_PLACEHOLDER,
                key_path: REDACTED_PLACEHOLDER,
                staking_path: REDACTED_PLACEHOLDER,
            });
            expect(redactMessage('EthereumTypedDataValueRequest', { member_path: [0, 1] })).toEqual(
                {
                    member_path: [0, 1],
                },
            );
        });
    });

    describe('device identity', () => {
        it('redacts the static session id and device labels', () => {
            expect(
                redactMessage('Initialize', { session_id: 'aabb', derive_cardano: true }),
            ).toEqual({ session_id: REDACTED_PLACEHOLDER, derive_cardano: true });
            expect(
                redactMessage('ApplySettings', { label: 'my wallet', use_passphrase: true }),
            ).toEqual({ label: REDACTED_PLACEHOLDER, use_passphrase: true });
        });

        it('redacts the WARD id of the wallet but keeps the head counter readable', () => {
            expect(redactMessage('WardSyncAck', { ward_id: 'aabb', counter: 3 })).toEqual({
                ward_id: REDACTED_PLACEHOLDER,
                counter: 3,
            });
        });
    });

    describe('keys and addresses', () => {
        it('redacts public key material', () => {
            expect(
                redactMessage('PublicKey', {
                    node: { depth: 3, public_key: 'aa' },
                    xpub: 'xpub123',
                    root_fingerprint: 1234,
                    descriptor: 'pkh(...)',
                }),
            ).toEqual({
                node: REDACTED_PLACEHOLDER,
                xpub: REDACTED_PLACEHOLDER,
                root_fingerprint: REDACTED_PLACEHOLDER,
                descriptor: REDACTED_PLACEHOLDER,
            });
        });

        it('redacts addresses and derivation paths of requests and responses', () => {
            expect(
                redactMessage('GetAddress', { address_n: [44, 0, 0], coin_name: 'Bitcoin' }),
            ).toEqual({ address_n: REDACTED_PLACEHOLDER, coin_name: 'Bitcoin' });
            expect(redactMessage('Address', { address: 'bc1qexample', mac: 'aa' })).toEqual({
                address: REDACTED_PLACEHOLDER,
                mac: REDACTED_PLACEHOLDER,
            });
            expect(
                redactMessage('TronTransferContract', { owner_address: 'aa', amount: 10 }),
            ).toEqual({ owner_address: REDACTED_PLACEHOLDER, amount: REDACTED_PLACEHOLDER });
        });

        it('redacts multisig keys nested in a request', () => {
            expect(
                redactMessage('GetAddress', {
                    coin_name: 'Bitcoin',
                    multisig: {
                        m: 2,
                        nodes: [{ depth: 1, chain_code: 'aa', public_key: 'bb' }],
                        pubkeys: [{ node: { depth: 1 }, address_n: [0] }],
                        signatures: ['aa'],
                    },
                }),
            ).toEqual({
                coin_name: 'Bitcoin',
                multisig: {
                    m: 2,
                    nodes: REDACTED_PLACEHOLDER,
                    pubkeys: REDACTED_PLACEHOLDER,
                    signatures: REDACTED_PLACEHOLDER,
                },
            });
        });

        it('redacts the contact attestation of an address and of the output that pays it', () => {
            expect(
                redactMessage('Address', {
                    address: 'bc1qexample',
                    contact_signature: 'aa',
                    contact_pubkey: 'bb',
                }),
            ).toEqual({
                address: REDACTED_PLACEHOLDER,
                contact_signature: REDACTED_PLACEHOLDER,
                contact_pubkey: REDACTED_PLACEHOLDER,
            });
            expect(
                redactMessage('TxAckOutput', {
                    tx: {
                        output: {
                            address: 'bc1qexample',
                            amount: 5678,
                            script_type: 'PAYTOADDRESS',
                            contact_pubkey: 'bb',
                            contact_signature: 'aa',
                        },
                    },
                }),
            ).toEqual({
                tx: {
                    output: {
                        address: REDACTED_PLACEHOLDER,
                        amount: REDACTED_PLACEHOLDER,
                        script_type: 'PAYTOADDRESS',
                        contact_pubkey: REDACTED_PLACEHOLDER,
                        contact_signature: REDACTED_PLACEHOLDER,
                    },
                },
            });
        });
    });

    describe('transactions', () => {
        it('redacts nested inputs and outputs but keeps the structure', () => {
            expect(
                redactMessage('TxAck', {
                    tx: {
                        version: 2,
                        inputs: [
                            {
                                address_n: [44, 0, 0, 0, 1],
                                prev_hash: 'aa'.repeat(32),
                                prev_index: 1,
                                script_sig: '',
                                sequence: 4294967293,
                                script_type: 'SPENDWITNESS',
                                amount: 1234,
                            },
                        ],
                        outputs: [
                            { address: 'bc1qexample', amount: 5678, script_type: 'PAYTOADDRESS' },
                            { address_n: [44, 0, 0, 1, 0], amount: 1, script_type: 'PAYTOWITNESS' },
                        ],
                    },
                }),
            ).toEqual({
                tx: {
                    version: 2,
                    inputs: [
                        {
                            address_n: REDACTED_PLACEHOLDER,
                            prev_hash: REDACTED_PLACEHOLDER,
                            prev_index: 1,
                            script_sig: REDACTED_PLACEHOLDER,
                            sequence: 4294967293,
                            script_type: 'SPENDWITNESS',
                            amount: REDACTED_PLACEHOLDER,
                        },
                    ],
                    outputs: [
                        {
                            address: REDACTED_PLACEHOLDER,
                            amount: REDACTED_PLACEHOLDER,
                            script_type: 'PAYTOADDRESS',
                        },
                        {
                            address_n: REDACTED_PLACEHOLDER,
                            amount: REDACTED_PLACEHOLDER,
                            script_type: 'PAYTOWITNESS',
                        },
                    ],
                },
            });
        });

        it('redacts the value of encrypted data and of typed data', () => {
            expect(redactMessage('EthereumTypedDataValueAck', { value: 'aa' })).toEqual({
                value: REDACTED_PLACEHOLDER,
            });
            expect(
                redactMessage('CipherKeyValue', {
                    address_n: [44],
                    key: 'Unlock vault',
                    value: 'aa',
                    encrypt: true,
                }),
            ).toEqual({
                address_n: REDACTED_PLACEHOLDER,
                key: 'Unlock vault',
                value: REDACTED_PLACEHOLDER,
                encrypt: true,
            });
        });

        it('redacts the amount and the call data of an Ethereum transaction only', () => {
            expect(
                redactMessage('EthereumSignTxEIP1559', {
                    to: '0xabc',
                    value: '01',
                    nonce: '02',
                    chain_id: 1,
                    max_gas_fee: 'aa',
                    max_priority_fee: 'bb',
                    gas_limit: 'cc',
                    data_initial_chunk: 'a9059cbb',
                    data_length: 68,
                    address_n: [44, 60],
                    access_list: [{ address: '0xdef', storage_keys: ['aa'] }],
                }),
            ).toEqual({
                to: REDACTED_PLACEHOLDER,
                value: REDACTED_PLACEHOLDER,
                nonce: '02',
                chain_id: 1,
                max_gas_fee: 'aa',
                max_priority_fee: 'bb',
                gas_limit: 'cc',
                data_initial_chunk: REDACTED_PLACEHOLDER,
                data_length: 68,
                address_n: REDACTED_PLACEHOLDER,
                access_list: REDACTED_PLACEHOLDER,
            });
            expect(
                redactMessage('EthereumSignTx', {
                    value: '01',
                    gas_price: 'aa',
                    data_initial_chunk: 'a9059cbb',
                }),
            ).toEqual({
                value: REDACTED_PLACEHOLDER,
                gas_price: 'aa',
                data_initial_chunk: REDACTED_PLACEHOLDER,
            });
            expect(redactMessage('EthereumTxAck', { data_chunk: 'aa' })).toEqual({
                data_chunk: REDACTED_PLACEHOLDER,
            });
        });

        it('redacts values and balances wherever they are', () => {
            expect(
                redactMessage('NotAMessage', {
                    value: 1,
                    call_value: 2,
                    balance: 3,
                    starting_balance: 4,
                    available_balance: 5,
                    balance_id: 'aa',
                    deposit: 7,
                    total_collateral: 8,
                    amount_unit: 'SATOSHI',
                    balanced: 6,
                }),
            ).toEqual({
                value: REDACTED_PLACEHOLDER,
                call_value: REDACTED_PLACEHOLDER,
                balance: REDACTED_PLACEHOLDER,
                starting_balance: REDACTED_PLACEHOLDER,
                available_balance: REDACTED_PLACEHOLDER,
                balance_id: REDACTED_PLACEHOLDER,
                deposit: REDACTED_PLACEHOLDER,
                total_collateral: REDACTED_PLACEHOLDER,
                // The enum of the unit and a name that only starts like a balance are not hidden.
                amount_unit: 'SATOSHI',
                balanced: 6,
            });
        });
    });

    describe('free-form text and data', () => {
        it('keeps messages readable, next to the keys they belong to', () => {
            expect(
                redactMessage('SignMessage', {
                    message: 'hello',
                    coin_name: 'Bitcoin',
                    address_n: [44],
                }),
            ).toEqual({ message: 'hello', coin_name: 'Bitcoin', address_n: REDACTED_PLACEHOLDER });
        });

        it('hides a nostr event that is signed, but not the request for the nostr key', () => {
            expect(
                redactMessage('NostrSignEvent', {
                    address_n: [44],
                    kind: 1,
                    content: 'gm',
                    tags: [],
                }),
            ).toBe(REDACTED_PLACEHOLDER);
            expect(
                redactMessage('NostrGetPubkey', { address_n: [44], show_display: true }),
            ).toEqual({ address_n: REDACTED_PLACEHOLDER, show_display: true });
        });

        it('redacts blocks of data but keeps their sizes readable', () => {
            expect(redactMessage('TxOutput', { op_return_data: 'aa', amount: 1 })).toEqual({
                op_return_data: REDACTED_PLACEHOLDER,
                amount: REDACTED_PLACEHOLDER,
            });
            expect(
                redactMessage('TxAck', { tx: { version: 1, extra_data: 'aa', extra_data_len: 4 } }),
            ).toEqual({
                tx: { version: 1, extra_data: REDACTED_PLACEHOLDER, extra_data_len: 4 },
            });
            expect(redactMessage('CardanoMessageDataResponse', { data: 'aa' })).toEqual({
                data: REDACTED_PLACEHOLDER,
            });
            expect(redactMessage('SolanaMessageSignature', { signed_data: 'aa' })).toEqual({
                signed_data: REDACTED_PLACEHOLDER,
            });
            expect(
                redactMessage('NotAMessage', {
                    data: 'a',
                    data_length: 1,
                    has_auxiliary_data: true,
                }),
            ).toEqual({ data: REDACTED_PLACEHOLDER, data_length: 1, has_auxiliary_data: true });
        });

        it('keeps device status messages readable', () => {
            expect(redactMessage('Success', { message: 'Settings applied' })).toEqual({
                message: 'Settings applied',
            });
            expect(
                redactMessage('Failure', { code: 'Failure_ActionCancelled', message: 'Cancelled' }),
            ).toEqual({ code: 'Failure_ActionCancelled', message: 'Cancelled' });
        });

        it('keeps the request for the next chunk of a contract call readable', () => {
            expect(redactMessage('EthereumTxRequest', { data_length: 68 })).toEqual({
                data_length: 68,
            });
        });
    });

    describe('what stays visible', () => {
        it('matches field names exactly instead of by substring', () => {
            expect(
                redactMessage('StellarSignTx', {
                    network_passphrase: 'Public Global Stellar Network',
                }),
            ).toEqual({ network_passphrase: 'Public Global Stellar Network' });
        });

        it('keeps booleans even when their name looks sensitive', () => {
            expect(redactMessage('EthereumERC7730FieldInfo', { lookup_address: true })).toEqual({
                lookup_address: true,
            });
            expect(
                redactMessage('ResetDevice', {
                    passphrase_protection: true,
                    pin_protection: false,
                }),
            ).toEqual({ passphrase_protection: true, pin_protection: false });
        });

        it('keeps enums whose name only contains a sensitive word', () => {
            expect(redactMessage('SignTx', { amount_unit: 'SATOSHI' })).toEqual({
                amount_unit: 'SATOSHI',
            });
        });

        it('keeps fee parameters and memos readable', () => {
            expect(redactMessage('CardanoSignTxInit', { fee: 170000, network_id: 1 })).toEqual({
                fee: 170000,
                network_id: 1,
            });
            expect(
                redactMessage('StellarSignTx', {
                    fee: 100,
                    memo_type: 'TEXT',
                    memo_text: 'invoice 42',
                }),
            ).toEqual({ fee: 100, memo_type: 'TEXT', memo_text: 'invoice 42' });
        });
    });

    describe('field name prefixes', () => {
        it('redacts fields of a family that a firmware update may extend', () => {
            expect(
                redactMessage('FutureMessage', {
                    signature_v2: 'a',
                    ownership_hint: 'b',
                    destination_memo: 'c',
                    unrelated: 'd',
                }),
            ).toEqual({
                signature_v2: REDACTED_PLACEHOLDER,
                ownership_hint: REDACTED_PLACEHOLDER,
                destination_memo: REDACTED_PLACEHOLDER,
                unrelated: 'd',
            });
        });
    });

    describe('values that are not messages', () => {
        it('redacts a binary field as one value and keeps the others untouched', () => {
            const payload = Buffer.from('firmware');
            const hash = Buffer.from('aa', 'hex');

            const result = redactMessage('FirmwareUpload', { payload, hash });

            expect(result).toEqual({ payload: REDACTED_PLACEHOLDER, hash });
            expect(Object(result)['hash']).toBe(hash);
        });

        it('does not turn a binary field of a kept name into an object', () => {
            const coinName = Buffer.from('btc');

            expect(redactMessage('GetAddress', { coin_name: coinName })).toEqual({
                coin_name: coinName,
            });
        });
    });

    describe('fail-closed behavior', () => {
        it('still redacts by field name when the message is not known', () => {
            expect(redactMessage('NotAMessage', { passphrase: 'a', other: 'b' })).toEqual({
                passphrase: REDACTED_PLACEHOLDER,
                other: 'b',
            });
        });

        it('does not take a message name for a prototype property', () => {
            expect(redactMessage('constructor', { passphrase: 'a' })).toEqual({
                passphrase: REDACTED_PLACEHOLDER,
            });
        });

        it('redacts a payload that is not an object', () => {
            expect(redactMessage('GetAddress', 'oops')).toBe(REDACTED_PLACEHOLDER);
            expect(redactMessage('GetAddress', [1])).toBe(REDACTED_PLACEHOLDER);
        });

        it('does not throw on a payload that cannot be walked', () => {
            const hostile = {
                get coin_name(): string {
                    throw new Error('boom');
                },
            };
            const cyclic: Record<string, unknown> = {};
            cyclic['self'] = cyclic;

            expect(redactMessage('GetAddress', hostile)).toBe(REDACTED_PLACEHOLDER);
            expect(redactMessage('GetAddress', cyclic)).toBe(REDACTED_PLACEHOLDER);
        });

        it('does not mutate the payload that is sent to the device', () => {
            const payload = { passphrase: 'correct horse', nested: { address: 'bc1q' } };

            redactMessage('PassphraseAck', payload);

            expect(payload).toEqual({ passphrase: 'correct horse', nested: { address: 'bc1q' } });
        });
    });
});

// The tests below hold the policy to the generated definitions. They are the only place where schemas
// are used: `redactMessage` itself works on plain objects.

const definitionsDirectory = join(__dirname, 'definitions');

const definitionModules: Record<string, AnyDesc>[] = readdirSync(definitionsDirectory)
    .filter(fileName => fileName.endsWith('_pb.js'))
    .map(fileName => require(join(definitionsDirectory, fileName)));

const isDescFile = (desc: AnyDesc): desc is DescFile => desc.kind === 'file';
const isDescEnum = (desc: AnyDesc): desc is DescEnum => desc.kind === 'enum';

const collectMessages = (message: DescMessage): DescMessage[] => [
    message,
    ...message.nestedMessages.flatMap(collectMessages),
];

const allDescriptors = definitionModules.flatMap(definitionModule =>
    Object.values(definitionModule),
);
const topLevelMessages = allDescriptors.filter(isDescFile).flatMap(file => file.messages);
const allMessages = topLevelMessages.flatMap(collectMessages);

// The `wire_type` option of `options.proto`. Messages that carry it share the wire id of another
// message, like the `TxAckInput` of `TxAck`, so the `MessageType` enum has no entry of their own.
const WIRE_TYPE_OPTION_NUMBER = 52002;

const hasWireTypeOption = (message: DescMessage) =>
    message.proto.options?.['$unknown']?.some(option => option.no === WIRE_TYPE_OPTION_NUMBER) ??
    false;

const wireMessageNames = new Set(
    allDescriptors
        .filter(isDescEnum)
        .filter(descEnum => ['MessageType', 'ThpMessageType'].includes(descEnum.name))
        .flatMap(descEnum => descEnum.values)
        .map(value => value.name.replace(/^(Thp)?MessageType_/, '')),
);

// Messages that are sent over the wire, i.e. the ones that can be logged as a top-level message.
const wireMessages = topLevelMessages.filter(
    message => wireMessageNames.has(message.name) || hasWireTypeOption(message),
);

const getMessageKey = (schema: DescMessage): string =>
    schema.parent ? `${getMessageKey(schema.parent)}.${schema.name}` : schema.name;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;

const isBooleanField = (field: DescField) =>
    (field.fieldKind === 'scalar' && field.scalar === ScalarType.BOOL) ||
    (field.fieldKind === 'list' && field.listKind === 'scalar' && field.scalar === ScalarType.BOOL);

const isEnumField = (field: DescField) =>
    field.fieldKind === 'enum' || (field.fieldKind === 'list' && field.listKind === 'enum');

const getNestedMessage = (field: DescField): DescMessage | undefined => {
    if (field.fieldKind === 'message') {
        return field.message;
    }

    return field.fieldKind === 'list' && field.listKind === 'message' ? field.message : undefined;
};

// A payload with every field set, so every rule of the policy has something to match.
const buildProbe = (schema: DescMessage, ancestors: DescMessage[] = []): Record<string, unknown> =>
    Object.fromEntries(
        schema.fields.map((field): [string, unknown] => {
            const nestedMessage = getNestedMessage(field);
            if (nestedMessage) {
                // A recursive message is cut short, its fields are probed on the way in.
                const nested = ancestors.includes(nestedMessage)
                    ? {}
                    : buildProbe(nestedMessage, [...ancestors, schema]);

                return [field.name, field.fieldKind === 'list' ? [nested] : nested];
            }

            if (isBooleanField(field)) {
                return [field.name, true];
            }

            if (isEnumField(field)) {
                return [field.name, 'ENUM_VALUE'];
            }

            return [field.name, 'probe'];
        }),
    );

type FieldOccurrence = {
    fieldKey: string;
    field: DescField;
    // The field, or a field that holds it, is replaced.
    isRedacted: boolean;
    // The field itself is replaced, not one of the fields that hold it.
    isReplaced: boolean;
};

// Matches the schema with the redacted probe, to see for every field whether it is hidden.
const collectOccurrences = (
    schema: DescMessage,
    redacted: unknown,
    isParentRedacted: boolean,
    ancestors: DescMessage[] = [],
): FieldOccurrence[] =>
    schema.fields.flatMap(field => {
        const value = isRecord(redacted) ? redacted[field.name] : undefined;
        const isReplaced = value === REDACTED_PLACEHOLDER;
        const isRedacted = isParentRedacted || isReplaced;
        const occurrence: FieldOccurrence = {
            fieldKey: `${getMessageKey(schema)}.${field.name}`,
            field,
            isRedacted,
            isReplaced,
        };

        const nestedMessage = getNestedMessage(field);
        if (!nestedMessage || ancestors.includes(nestedMessage)) {
            return [occurrence];
        }

        const nestedValue = Array.isArray(value) ? value[0] : value;

        return [
            occurrence,
            ...collectOccurrences(nestedMessage, nestedValue, isRedacted, [...ancestors, schema]),
        ];
    });

const wireOccurrences = wireMessages.flatMap(schema => {
    const redacted = redactMessage(schema.name, buildProbe(schema));

    return collectOccurrences(schema, redacted, redacted === REDACTED_PLACEHOLDER);
});

// Fields whose name hints at sensitive data, yet which are logged on purpose. Every entry is a
// reviewed decision: adding a firmware field that matches the hint fails the guard below until the
// policy redacts it or it is listed here.
const REVIEWED_NON_SENSITIVE_FIELDS: ReadonlySet<string> = new Set([
    // Hashes of parts of a transaction or of typed data. They cannot be turned back into the content,
    // and they are what the user compares on the device.
    'CardanoSignTxInit.script_data_hash',
    'CardanoTxOutput.datum_hash',
    'CardanoPoolMetadataType.hash',
    'CardanoTxAuxiliaryData.hash',
    'CardanoTxAuxiliaryDataSupplement.auxiliary_data_hash',
    'EthereumSignTypedData.show_message_hash',
    'EthereumSignTypedHash.domain_separator_hash',
    'EthereumSignTypedHash.message_hash',
    'StellarSignTx.memo_hash',
    // Names that are free-form text and not key material.
    'CipherKeyValue.key',
    'StellarManageDataOp.key',
    // A chunk of the certificates of the device, public by design.
    'AuthenticityProofChunk.chunk',
    // Public network parameters.
    'StellarSignTx.network_passphrase',
    'StellarSignSorobanAuthorization.network_passphrase',
    'StellarContractExecutable.wasm_hash',
    // Function selectors and EIP-712 member indexes of Ethereum requests.
    'EthereumDefinitionRequest.func_sig',
    'EthereumTypedDataValueRequest.member_path',
    // Sizes, offsets, indexes and counts that describe the shape of a transfer.
    'CardanoNativeScript.required_signatures_count',
    'CardanoSignTxInit.witness_requests_count',
    'CardanoSignTxInit.required_signers_count',
    'CardanoTxOutput.reference_script_size',
    'RecoveryDevice.word_count',
    'StellarSetOptionsOp.signer_weight',
    // Deprecated numeric option, not a passphrase.
    'ApplySettings._passphrase_source',
    // The debug link of emulators and test devices, which is readable on purpose: the positions of the
    // words that are shown, the digest of a THP handshake and the names of entries of a test storage.
    'DebugLinkState.recovery_word_pos',
    'DebugLinkState.reset_word_pos',
    'DebugLinkGetPairingInfo.handshake_hash',
    'DebugLinkPairingInfo.handshake_hash',
    'DebugLinkK1N1Read.key',
    'DebugLinkK1N1Write.key',
    // Hashes and proofs of firmware, apps and the device itself, public by design.
    'FirmwareUpload.hash',
    'FirmwareHash.hash',
    'ExtAppLoad.fingerprint',
    'ExtAppHeaderAck.proof',
    'ExtAppDataChunkAck.hash',
    'AuthenticityProof.optiga_signature',
    'AuthenticityProof.tropic_signature',
    'AuthenticityProof.mcu_signature',
    'AuthenticityProofSizes.optiga_signature',
    'AuthenticityProofSizes.tropic_signature',
    'AuthenticityProofSizes.mcu_signature',
    // Decred specifics.
    'TxAck.TransactionType.TxInputType.decred_tree',
    'TxAck.TransactionType.TxOutputBinType.decred_script_version',
    'TxInput.decred_tree',
    'PrevInput.decred_tree',
    'PrevOutput.decred_script_version',
]);

const SENSITIVE_NAME_HINT =
    /^to$|chunk|fingerprint|send_|delegate|pass|pin|word|seed|secret|mnemonic|entropy|key|addr|xpub|node|cred|label|session|device_id|serial|mac|host|path|amount|balance|hash|sig|script|witness|proof|identity|account/i;

describe('redaction policy drift guard', () => {
    it('reads the wire messages of the generated definitions', () => {
        expect(allMessages.length).toBeGreaterThan(300);
        expect(wireMessages.length).toBeGreaterThan(200);
    });

    it('hides every occurrence of a field that looks sensitive, or has it reviewed', () => {
        // A field that holds a message is not looked at, but the fields inside of it are.
        const unclassified = wireOccurrences
            .filter(({ field }) => SENSITIVE_NAME_HINT.test(field.name))
            .filter(({ field }) => !isBooleanField(field) && !isEnumField(field))
            .filter(({ field }) => !getNestedMessage(field))
            .filter(({ isRedacted }) => !isRedacted)
            .map(({ fieldKey }) => fieldKey)
            .filter(fieldKey => !REVIEWED_NON_SENSITIVE_FIELDS.has(fieldKey));

        expect([...new Set(unclassified)]).toEqual([]);
    });

    it('keeps no reviewed entry that went stale', () => {
        // An entry is needed while its field is logged and looks sensitive, otherwise it is noise.
        const staleEntries = [...REVIEWED_NON_SENSITIVE_FIELDS].filter(
            fieldKey =>
                !wireOccurrences.some(
                    occurrence =>
                        occurrence.fieldKey === fieldKey &&
                        !occurrence.isRedacted &&
                        SENSITIVE_NAME_HINT.test(occurrence.field.name),
                ),
        );

        expect(staleEntries).toEqual([]);
    });

    it('never replaces a flag or an enum by its name alone', () => {
        const replaced = wireOccurrences
            .filter(({ field }) => isBooleanField(field) || isEnumField(field))
            .filter(({ isReplaced }) => isReplaced)
            .map(({ fieldKey }) => fieldKey);

        expect([...new Set(replaced)]).toEqual([]);
    });
});
