const HEX_ALPHABET = '0123456789abcdef';
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

type CreateDemoIdentifierParams = {
    seed: string;
    length: number;
    alphabet: string;
};

// A seeded generator instead of a hash library: the identifiers only have to look like hashes and
// be the same on every load, and the demo chunk stays free of dependencies.
const createDemoIdentifier = ({ seed, length, alphabet }: CreateDemoIdentifierParams) => {
    let state = 2166136261;

    for (const character of seed) {
        state = Math.imul(state ^ character.charCodeAt(0), 16777619) >>> 0;
    }

    let identifier = '';

    for (let index = 0; index < length; index++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        // The high bits of a linear congruential generator are the well-distributed ones.
        identifier += alphabet[Math.floor((state / 4294967296) * alphabet.length)];
    }

    return identifier;
};

/** A 64-character hex string that looks like a transaction or block hash. */
export const createDemoHash = (seed: string) =>
    createDemoIdentifier({ seed, length: 64, alphabet: HEX_ALPHABET });

/** A base58 string, as Solana encodes its signatures and block hashes. */
export const createDemoBase58 = (seed: string, length: number) =>
    createDemoIdentifier({ seed, length, alphabet: BASE58_ALPHABET });

type GetDemoTimestampParams = {
    day: number;
    hour: number;
    minute: number;
};

/** Unix time of a moment in July 2026 (UTC), the month the demo history happens in. */
export const getDemoTimestamp = ({ day, hour, minute }: GetDemoTimestampParams) =>
    Date.UTC(2026, 6, day, hour, minute) / 1000;

const JULY_START_TIMESTAMP = getDemoTimestamp({ day: 1, hour: 0, minute: 0 });

// Approximate chain heights on 1 July 2026 and block intervals. They only have to stay below the
// real chain tips, so that the demo transactions never show a negative confirmation count.
const DEMO_CHAINS = {
    btc: { heightAtJulyStart: 956_800, secondsPerBlock: 600 },
    eth: { heightAtJulyStart: 25_448_229, secondsPerBlock: 12 },
    sol: { heightAtJulyStart: 428_600_000, secondsPerBlock: 0.4 },
    ada: { heightAtJulyStart: 13_680_000, secondsPerBlock: 20 },
    trx: { heightAtJulyStart: 84_200_000, secondsPerBlock: 3 },
    xrp: { heightAtJulyStart: 105_100_000, secondsPerBlock: 3.9 },
} as const;

type DemoChain = keyof typeof DEMO_CHAINS;

/** The block a transaction of the given time would be mined in, so equal times share a block. */
export const getDemoBlockHeight = (chain: DemoChain, timestamp: number) => {
    const { heightAtJulyStart, secondsPerBlock } = DEMO_CHAINS[chain];

    return heightAtJulyStart + Math.floor((timestamp - JULY_START_TIMESTAMP) / secondsPerBlock);
};

/** Cardano counts absolute slots, one per second since the Shelley era began. */
export const getDemoCardanoSlot = (timestamp: number) => timestamp - 1_591_566_291;
