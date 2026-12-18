import { bech32 } from '@scure/base';

import { MessagesSchema as PROTO } from '@trezor/protobuf';

// The Everstake DRep in both spellings, as wallet-constants names it.
const EVERSTAKE_DREP = {
    hex: 'ce179dfd95a1a136666945aee81a784b0d96541ffcbc6a3b4cfa71eb',
    bech32: 'drep1yt8p080ajks6zdnxd9z6a6q60p9sm9j5rl7tc63mfna8r6cnp4wr3',
};

const DREP_HASH = '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39';
const DREP_CIP105_KEY_HASH = 'drep1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknjmv589e';
const DREP_VKH_KEY_HASH = 'drep_vkh1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknjat06vr';
const DREP_CIP105_SCRIPT_HASH = 'drep_script1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknj5wf0ec';
const DREP_CIP129_KEY_HASH = 'drep1yfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsqdglp';
const DREP_CIP129_SCRIPT_HASH = 'drep1ydpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsjaelx';

const DREP_CC_HOT_HEADER = 'drep1qfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgzsugcp';
const DREP_RESERVED_HEADER = 'drep1y9pfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsl5jlg';

const EVERSTAKE_DREP_CIP105 = 'drep1ectemlv45xsnvenfgkhwsxncfvxev4qllj7x5w6vlfc7kmd9zcs';

const PREDEFINED_DREP_ID = 'drep_always_abstain';

const drepHashBytes = Buffer.from(DREP_HASH, 'hex');
const encodeDrepId = (prefix: string, payload: Uint8Array) =>
    bech32.encode(prefix, bech32.toWords(payload));

const DREP_SCRIPT_WITH_CIP129_PAYLOAD = encodeDrepId(
    'drep_script',
    Uint8Array.from([0x23, ...drepHashBytes]),
);
const DREP_VKH_WITH_CIP129_PAYLOAD = encodeDrepId(
    'drep_vkh',
    Uint8Array.from([0x22, ...drepHashBytes]),
);
const DREP_TRUNCATED_HASH = encodeDrepId('drep', drepHashBytes.subarray(1));
const POOL_ID = encodeDrepId('pool', drepHashBytes);

const DREP_BROKEN_CHECKSUM = DREP_CIP129_KEY_HASH.replace(/.$/, character =>
    character === 'q' ? 'p' : 'q',
);
const DREP_UPPERCASE = DREP_CIP129_KEY_HASH.toUpperCase();
const DREP_MIXED_CASE = `${DREP_CIP129_KEY_HASH.slice(0, 10).toUpperCase()}${DREP_CIP129_KEY_HASH.slice(10)}`;

export const validateCardanoDrep = [
    { description: 'CIP-129 key hash', drepId: DREP_CIP129_KEY_HASH, result: true },
    { description: 'CIP-129 script hash', drepId: DREP_CIP129_SCRIPT_HASH, result: true },
    { description: 'legacy CIP-105 key hash', drepId: DREP_CIP105_KEY_HASH, result: true },
    { description: 'amended CIP-105 key hash', drepId: DREP_VKH_KEY_HASH, result: true },
    { description: 'CIP-105 script hash', drepId: DREP_CIP105_SCRIPT_HASH, result: true },
    { description: 'the Everstake DRep', drepId: EVERSTAKE_DREP.bech32, result: true },
    { description: 'an all-uppercase id', drepId: DREP_UPPERCASE, result: true },
    {
        description: 'CIP-129 payload headed by a CC hot credential',
        drepId: DREP_CC_HOT_HEADER,
        result: false,
    },
    {
        description: 'CIP-129 payload with an undefined credential type',
        drepId: DREP_RESERVED_HEADER,
        result: false,
    },
    {
        description: 'CIP-129 payload spelled `drep_script`',
        drepId: DREP_SCRIPT_WITH_CIP129_PAYLOAD,
        result: false,
    },
    {
        description: 'CIP-129 payload spelled `drep_vkh`',
        drepId: DREP_VKH_WITH_CIP129_PAYLOAD,
        result: false,
    },
    { description: 'a hash one byte short', drepId: DREP_TRUNCATED_HASH, result: false },
    { description: 'a pool id', drepId: POOL_ID, result: false },
    { description: 'a broken checksum', drepId: DREP_BROKEN_CHECKSUM, result: false },
    { description: 'a mixed-case id', drepId: DREP_MIXED_CASE, result: false },
    { description: 'the always-abstain id', drepId: PREDEFINED_DREP_ID, result: false },
    { description: 'the no-confidence id', drepId: 'drep_always_no_confidence', result: false },
    { description: 'an empty string', drepId: '', result: false },
    { description: 'arbitrary text', drepId: 'not-a-drep', result: false },
    { description: 'a bare hex hash', drepId: EVERSTAKE_DREP.hex, result: false },
];

const keyHashCredential = { type: PROTO.CardanoDRepType.KEY_HASH, hex: DREP_HASH };
const scriptHashCredential = { type: PROTO.CardanoDRepType.SCRIPT_HASH, hex: DREP_HASH };

export const decodeCardanoDrepId = [
    {
        description: 'legacy CIP-105 key hash',
        drepId: DREP_CIP105_KEY_HASH,
        result: keyHashCredential,
    },
    {
        description: 'amended CIP-105 key hash',
        drepId: DREP_VKH_KEY_HASH,
        result: keyHashCredential,
    },
    { description: 'CIP-129 key hash', drepId: DREP_CIP129_KEY_HASH, result: keyHashCredential },
    {
        description: 'CIP-105 script hash',
        drepId: DREP_CIP105_SCRIPT_HASH,
        result: scriptHashCredential,
    },
    {
        description: 'CIP-129 script hash',
        drepId: DREP_CIP129_SCRIPT_HASH,
        result: scriptHashCredential,
    },
    {
        description: 'the Everstake DRep, pinned to the hash the device is sent',
        drepId: EVERSTAKE_DREP.bech32,
        result: { type: PROTO.CardanoDRepType.KEY_HASH, hex: EVERSTAKE_DREP.hex },
    },
    { description: 'an unsupported header byte', drepId: DREP_CC_HOT_HEADER, result: null },
    { description: 'the always-abstain id', drepId: PREDEFINED_DREP_ID, result: null },
    { description: 'an empty string', drepId: '', result: null },
];

export const normalizeCardanoDrepId = [
    {
        description: 'legacy CIP-105 key hash',
        drepId: DREP_CIP105_KEY_HASH,
        result: DREP_CIP129_KEY_HASH,
    },
    {
        description: 'amended CIP-105 key hash',
        drepId: DREP_VKH_KEY_HASH,
        result: DREP_CIP129_KEY_HASH,
    },
    {
        description: 'CIP-105 script hash',
        drepId: DREP_CIP105_SCRIPT_HASH,
        result: DREP_CIP129_SCRIPT_HASH,
    },
    {
        description: 'a canonical key hash is returned unchanged',
        drepId: DREP_CIP129_KEY_HASH,
        result: DREP_CIP129_KEY_HASH,
    },
    {
        description: 'a canonical script hash is returned unchanged',
        drepId: DREP_CIP129_SCRIPT_HASH,
        result: DREP_CIP129_SCRIPT_HASH,
    },
    {
        description: 'an all-uppercase id is lowercased',
        drepId: DREP_UPPERCASE,
        result: DREP_CIP129_KEY_HASH,
    },
    {
        description: 'the Everstake DRep in the legacy spelling',
        drepId: EVERSTAKE_DREP_CIP105,
        result: EVERSTAKE_DREP.bech32,
    },
    {
        description: 'the Everstake DRep constant',
        drepId: EVERSTAKE_DREP.bech32,
        result: EVERSTAKE_DREP.bech32,
    },
    { description: 'an unsupported header byte', drepId: DREP_CC_HOT_HEADER, result: null },
    { description: 'the always-abstain id', drepId: PREDEFINED_DREP_ID, result: null },
    { description: 'an empty string', drepId: '', result: null },
    { description: 'arbitrary text', drepId: 'not-a-drep', result: null },
];

export const isCardanoDrepIdCip129 = [
    { description: 'CIP-129 key hash', drepId: DREP_CIP129_KEY_HASH, result: true },
    { description: 'CIP-129 script hash', drepId: DREP_CIP129_SCRIPT_HASH, result: true },
    { description: 'an all-uppercase CIP-129 id', drepId: DREP_UPPERCASE, result: true },
    {
        description: 'the Everstake DRep constant',
        drepId: EVERSTAKE_DREP.bech32,
        result: true,
    },
    { description: 'legacy CIP-105 key hash', drepId: DREP_CIP105_KEY_HASH, result: false },
    { description: 'amended CIP-105 key hash', drepId: DREP_VKH_KEY_HASH, result: false },
    { description: 'CIP-105 script hash', drepId: DREP_CIP105_SCRIPT_HASH, result: false },
    {
        description: 'an uppercase legacy CIP-105 key hash',
        drepId: DREP_CIP105_KEY_HASH.toUpperCase(),
        result: false,
    },
    { description: 'an unsupported header byte', drepId: DREP_CC_HOT_HEADER, result: false },
    { description: 'the always-abstain id', drepId: PREDEFINED_DREP_ID, result: false },
    { description: 'an empty string', drepId: '', result: false },
];

export const areCardanoDrepIdsEqual = [
    {
        description: 'legacy and canonical key hash',
        drepIdA: DREP_CIP105_KEY_HASH,
        drepIdB: DREP_CIP129_KEY_HASH,
        result: true,
    },
    {
        description: 'amended CIP-105 and canonical key hash',
        drepIdA: DREP_VKH_KEY_HASH,
        drepIdB: DREP_CIP129_KEY_HASH,
        result: true,
    },
    {
        description: 'CIP-105 and canonical script hash',
        drepIdA: DREP_CIP105_SCRIPT_HASH,
        drepIdB: DREP_CIP129_SCRIPT_HASH,
        result: true,
    },
    {
        description: 'the Everstake DRep in both spellings',
        drepIdA: EVERSTAKE_DREP_CIP105,
        drepIdB: EVERSTAKE_DREP.bech32,
        result: true,
    },
    {
        description: 'the always-abstain id against itself',
        drepIdA: PREDEFINED_DREP_ID,
        drepIdB: PREDEFINED_DREP_ID,
        result: true,
    },
    {
        description: 'a script hash and a key hash sharing one hash',
        drepIdA: DREP_CIP105_SCRIPT_HASH,
        drepIdB: DREP_CIP105_KEY_HASH,
        result: false,
    },
    {
        description: 'both canonical spellings of one hash',
        drepIdA: DREP_CIP129_SCRIPT_HASH,
        drepIdB: DREP_CIP129_KEY_HASH,
        result: false,
    },
    {
        description: 'two different DReps',
        drepIdA: DREP_CIP129_KEY_HASH,
        drepIdB: EVERSTAKE_DREP.bech32,
        result: false,
    },
    {
        description: 'the two predefined ids',
        drepIdA: PREDEFINED_DREP_ID,
        drepIdB: 'drep_always_no_confidence',
        result: false,
    },
    {
        description: 'the always-abstain id against a real DRep',
        drepIdA: PREDEFINED_DREP_ID,
        drepIdB: DREP_CIP129_KEY_HASH,
        result: false,
    },
    { description: 'two accounts with no delegation', drepIdA: null, drepIdB: null, result: false },
    { description: 'two empty strings', drepIdA: '', drepIdB: '', result: false },
    {
        description: 'a DRep against no delegation',
        drepIdA: DREP_CIP129_KEY_HASH,
        drepIdB: undefined,
        result: false,
    },
];

export const getCardanoDrepId = [
    {
        description: 'a legacy key hash is converted',
        drep: { drepId: EVERSTAKE_DREP_CIP105, hasScript: false },
        result: EVERSTAKE_DREP.bech32,
    },
    {
        description: 'a legacy id flagged as a script by the backend',
        drep: { drepId: DREP_CIP105_KEY_HASH, hasScript: true },
        result: DREP_CIP129_SCRIPT_HASH,
    },
    {
        description: 'a CIP-105 script id is converted',
        drep: { drepId: DREP_CIP105_SCRIPT_HASH, hasScript: false },
        result: DREP_CIP129_SCRIPT_HASH,
    },
    {
        description: 'an already canonical id',
        drep: { drepId: DREP_CIP129_KEY_HASH, hasScript: false },
        result: DREP_CIP129_KEY_HASH,
    },
    {
        description: 'a predefined id passes through unchanged',
        drep: { drepId: PREDEFINED_DREP_ID, hasScript: false },
        result: PREDEFINED_DREP_ID,
    },
];
