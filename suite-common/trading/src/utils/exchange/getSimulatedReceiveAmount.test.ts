import type { CryptoId, ExchangeTrade } from 'invity-api';

import { type NetworkTxSimulationResult } from '@suite-common/tx-simulation';

import { getSimulatedReceiveAmount } from './getSimulatedReceiveAmount';

const USDC_CONTRACT = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';

const nativeAssetDiff = {
    asset_type: 'NATIVE',
    asset: { type: 'NATIVE', chain_id: 1, chain_name: 'ethereum', decimals: 18 },
    // 1 ETH
    in: [{ raw_value: '0xde0b6b3a7640000', value: '1' }],
    out: [],
};

const usdcAssetDiff = {
    asset_type: 'ERC20',
    asset: { type: 'ERC20', address: USDC_CONTRACT.toLowerCase(), decimals: 6 },
    // 250 USDC
    in: [{ raw_value: '0xee6b280', value: '250' }],
    out: [],
};
type CreateSimulationResultParams = {
    simulationStatus?: 'Success' | 'Error';
    method?: 'ethereumSignTransaction' | 'ethereumSignTypedData';
};

const createSimulationResult = (
    assetsDiffs: unknown[],
    {
        simulationStatus = 'Success',
        method = 'ethereumSignTransaction',
    }: CreateSimulationResultParams = {},
): NetworkTxSimulationResult =>
    ({
        method,
        payload: {
            needsDisclaimer: false,
            simulation: {
                status: simulationStatus,
                account_summary: { assets_diffs: assetsDiffs },
            },
        },
    }) as unknown as NetworkTxSimulationResult;

type SimulatedQuote = Pick<ExchangeTrade, 'send' | 'receive' | 'signData'>;

const ETH_CRYPTO_ID = 'ethereum' as CryptoId;
const USDC_CRYPTO_ID = `ethereum--${USDC_CONTRACT}` as CryptoId;

const nativeReceiveQuote: SimulatedQuote = { send: USDC_CRYPTO_ID, receive: ETH_CRYPTO_ID };
const tokenReceiveQuote: SimulatedQuote = { send: ETH_CRYPTO_ID, receive: USDC_CRYPTO_ID };
const crossChainQuote: SimulatedQuote = { send: ETH_CRYPTO_ID, receive: 'bitcoin' as CryptoId };
const eip712Quote: SimulatedQuote = {
    ...tokenReceiveQuote,
    signData: { type: 'eip712-typed-data', data: {} },
};

describe('getSimulatedReceiveAmount', () => {
    it('returns null without a simulation result', () => {
        expect(getSimulatedReceiveAmount(undefined, nativeReceiveQuote)).toBeNull();
    });

    it('returns null without a quote', () => {
        const result = createSimulationResult([nativeAssetDiff]);

        expect(getSimulatedReceiveAmount(result, undefined)).toBeNull();
    });

    it('returns null when the simulation errored', () => {
        const result = createSimulationResult([nativeAssetDiff], { simulationStatus: 'Error' });

        expect(getSimulatedReceiveAmount(result, nativeReceiveQuote)).toBeNull();
    });

    it('returns the incoming native amount for a native receive asset', () => {
        const result = createSimulationResult([usdcAssetDiff, nativeAssetDiff]);

        expect(getSimulatedReceiveAmount(result, nativeReceiveQuote)).toBe('1');
    });

    it('matches an ERC20 receive asset by contract address case-insensitively', () => {
        const result = createSimulationResult([nativeAssetDiff, usdcAssetDiff]);

        expect(getSimulatedReceiveAmount(result, tokenReceiveQuote)).toBe('250');
    });

    it('prefers exact raw_value math over the float-derived value', () => {
        // Real API sample: raw_value 0xed425 = 971813 subunits at 6 decimals
        // is exactly 0.971813, while `value` carries float noise.
        const result = createSimulationResult([
            {
                ...usdcAssetDiff,
                in: [{ raw_value: '0xed425', value: '0.971813000000000038' }],
            },
        ]);

        expect(getSimulatedReceiveAmount(result, tokenReceiveQuote)).toBe('0.971813');
    });

    it('sums multiple incoming transfers of the receive asset', () => {
        // 250 USDC + 50.5 USDC
        const result = createSimulationResult([
            {
                ...usdcAssetDiff,
                in: [{ raw_value: '0xee6b280' }, { raw_value: '0x30291a0' }],
            },
        ]);

        expect(getSimulatedReceiveAmount(result, tokenReceiveQuote)).toBe('300.5');
    });

    it('falls back to value when the asset decimals are unknown', () => {
        const result = createSimulationResult([
            {
                ...usdcAssetDiff,
                asset: { type: 'NONERC', address: USDC_CONTRACT.toLowerCase() },
                in: [{ raw_value: '0xee6b280', value: '250' }],
            },
        ]);

        expect(getSimulatedReceiveAmount(result, tokenReceiveQuote)).toBe('250');
    });

    it('returns 0 when a same-chain swap simulation shows no incoming receive asset', () => {
        const result = createSimulationResult([{ ...nativeAssetDiff, in: [] }]);

        expect(getSimulatedReceiveAmount(result, nativeReceiveQuote)).toBe('0');
    });

    it('returns 0 when a same-chain swap simulation changes only other assets', () => {
        const result = createSimulationResult([usdcAssetDiff]);

        expect(getSimulatedReceiveAmount(result, nativeReceiveQuote)).toBe('0');
    });

    it('returns 0 when a same-chain swap simulation shows no asset changes', () => {
        const result = createSimulationResult([]);

        expect(getSimulatedReceiveAmount(result, tokenReceiveQuote)).toBe('0');
    });

    it('returns 0 when the incoming receive asset transfers sum to zero', () => {
        const result = createSimulationResult([
            { ...usdcAssetDiff, in: [{ raw_value: '0x0', value: '0' }] },
        ]);

        expect(getSimulatedReceiveAmount(result, tokenReceiveQuote)).toBe('0');
    });

    it('returns null for a cross-chain swap whose receive asset does not arrive on the simulated chain', () => {
        const result = createSimulationResult([usdcAssetDiff]);

        expect(getSimulatedReceiveAmount(result, crossChainQuote)).toBeNull();
    });

    it('returns null for a same-chain EIP-712 order whose simulation shows no asset changes', () => {
        const result = createSimulationResult([], { method: 'ethereumSignTypedData' });

        expect(getSimulatedReceiveAmount(result, eip712Quote)).toBeNull();
    });

    it('returns null without an incoming receive asset when the send network is unknown', () => {
        const result = createSimulationResult([]);

        expect(
            getSimulatedReceiveAmount(result, {
                ...nativeReceiveQuote,
                send: 'unknown' as CryptoId,
            }),
        ).toBeNull();
    });

    it('returns null when an incoming transfer cannot be valued', () => {
        const result = createSimulationResult([
            {
                ...usdcAssetDiff,
                asset: { type: 'NONERC', address: USDC_CONTRACT.toLowerCase() },
                in: [{ raw_value: '0xee6b280' }],
            },
        ]);

        expect(getSimulatedReceiveAmount(result, tokenReceiveQuote)).toBeNull();
    });
});
