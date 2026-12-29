import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    type Account,
    type FormState,
    type FormStateTrading,
    type FormStateTradingSell,
    type StakeFormState,
} from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import type { CardanoOutput, TokenInfo } from '@trezor/connect';
import {
    Calldata,
    EARN_YIELD_CLAIM_PROVIDER,
    asEvmAddress,
    getPrecomposedTxWithAccountToken,
} from '@trezor/network-ethereum-suite-common';
import {
    type GeneralPrecomposedTransaction,
    type GeneralPrecomposedTransactionFinal,
    type PrecomposedTransactionCardanoFinal,
    type PrecomposedTransactionFinalBumpFeeRbf,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { buildApprovalTransactionData } from './allowanceUtils';
import {
    constructTransactionReviewOutputs,
    getIsClearSignedEvmClaimFlow,
    isClearSignedEvmTradingSwapTransaction,
    isClearSignedWrappedNativeTransaction,
    isDeviceReviewOnlyTransaction,
} from './reviewTransactionUtils';

const ethSymbol = asNetworkSymbol('eth');
const bscSymbol = asNetworkSymbol('bsc');

const buildPrecomposedTx = (to: string | undefined): GeneralPrecomposedTransactionFinal =>
    ({
        outputs: to ? [{ address: to, amount: '0' }] : [],
    }) as unknown as GeneralPrecomposedTransactionFinal;

// LI.FI Diamond swapTokensMultipleV3ERC20ToERC20 — from the user's screenshot
const LIFI_DIAMOND = '0x1231DEB6f5749EF6cE6943a275A1D3E7486F4EaE';
const LIFI_SWAP_DATA = `0x5fd9ae2e${'00'.repeat(32 * 4)}`;

// ERC-20 transfer (global selector a9059cbb) — works on any contract
const ERC20_TRANSFER_DATA = `0xa9059cbb${'00'.repeat(32 * 2)}`;

// Everstake staking pool
const EVERSTAKE_POOL = '0xD523794C879D9eC028960a231F866758e405bE34';
const STAKE_DATA = `0x3a29dbae${'00'.repeat(32)}`;
const UNSTAKE_DATA = `0x76ec871c${'00'.repeat(32 * 3)}`;
const CLAIM_DATA = '0x33986ffa';

// Merkl distributor claim(address[],address[],uint256[],bytes32[][]) — DeFi yield rewards claim
const MERKL_DISTRIBUTOR = '0x3Ef3D8bA38EBe18DB133cEc108f4D14CE00Dd9Ae';
const YIELD_CLAIM_SENDER = asEvmAddress('0x9eA3721B5Bf3b64b4418c38B603154d2D597FAE3');
const YIELD_CLAIM_DATA = Calldata.evm.distributor.claim.encode(
    {
        users: [YIELD_CLAIM_SENDER],
        tokens: [asEvmAddress('0x58D97B57BB95320F9a05dC918Aef65434969c2B2')],
        amounts: [new BigNumber('848795999565318')],
        proofs: [['0xd8f0361b28675e4ac82f066f7abdaaffaa6e0fbd418f60dca41ae70656edd18b']],
    },
    { sender: YIELD_CLAIM_SENDER },
).data!;

const ERC20_APPROVE_SPENDER = '0x0000000000000000000000000000000000001234';
const ERC20_APPROVE_DATA = buildApprovalTransactionData({
    amount: '1',
    spender: ERC20_APPROVE_SPENDER,
});
const ERC20_REVOKE_DATA = buildApprovalTransactionData({
    amount: '0',
    spender: ERC20_APPROVE_SPENDER,
});

// Canonical WETH (Wrapped Ether) — clear-signed wrap/unwrap (deposit/withdraw) on mainnet
const WETH_MAINNET = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';
const WETH_DEPOSIT_DATA = '0xd0e30db0'; // deposit() — wrap
const WETH_WITHDRAW_DATA = `0x2e1a7d4d${'00'.repeat(32)}`; // withdraw(uint256) — unwrap
const TRON_REPRESENTATIVE_A = 'TN3W4H6rK2ce4vX9YnFQHwKENnHjoxb3m9';
const TRON_REPRESENTATIVE_B = 'TKWJhMU8NAviZ9TN5hroaFQPZ83FNctzz4';
// WBNB on BSC — a wrapped native the firmware does NOT clear-sign
const WBNB_BSC = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c';
const CARDANO_RECIPIENT =
    'addr1qxydgvqy0ds8c4tl66gqhye2m39pmqazzkp86e7k7pe9ac6cfqvg5vpkpwrmcxlz2e8mqpnpuwqnnl3a9jvglv9dxs2qmk4c3q';
const CARDANO_POLICY_ID = 'a0028f350aaabe0545fdcb56b039bfb08e4bb4d8c4d7c3c7d481c235';
const CARDANO_ONE_ASSET_NAME_HEX = '4f4e45';
const CARDANO_TWO_ASSET_NAME_HEX = '54574f';

const buildTrading = (overrides: Partial<FormStateTrading> = {}): FormStateTrading => ({
    activeSection: 'exchange',
    isSlip24Active: false,
    recipientName: 'LiFi',
    send: {
        cryptoId: undefined,
        accountKey: 'eth-account' as Account['key'],
        symbol: ethSymbol,
        amount: '1',
    },
    receive: {
        cryptoId: undefined,
        accountKey: 'eth-account' as Account['key'],
        symbol: ethSymbol,
        amount: '0.97',
    },
    receiveAddress: '0x9eA3721B5Bf3b64b4418c38B603154d2D597FAE3',
    ...overrides,
});

const buildSellTrading = (overrides: Partial<FormStateTradingSell> = {}): FormStateTradingSell => ({
    activeSection: 'sell',
    isSlip24Active: true,
    recipientName: 'Banxa',
    send: {
        cryptoId: undefined,
        accountKey: 'eth-account' as Account['key'],
        symbol: ethSymbol,
        amount: '1',
    },
    receive: {
        amount: '2500',
        fiatCurrency: 'USD',
    },
    ...overrides,
});

const buildFormState = (overrides: Partial<FormState> = {}): FormState => ({
    outputs: [],
    feePerUnit: '1',
    feeLimit: '21000',
    options: [],
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
    transactionData: undefined,
    trading: undefined,
    ...overrides,
});

const buildEthereumAccount = (overrides: Partial<Account> = {}): Account =>
    mockWalletAccount({
        symbol: ethSymbol,
        accountType: 'normal',
        ...overrides,
    });

// Clear signing is version-gated per selector: swaps from 2.12.1, WETH wrap/unwrap from 2.12.4.
// Use the highest threshold so every clear-signed flow is covered by one fixture.
const buildUpdatedDevice = () =>
    mockSuiteDevice(undefined, {
        major_version: 2,
        minor_version: 12,
        patch_version: 4,
    });

// Model One firmware predates the updated send flow (2.6.0), so it reviews via the legacy flow.
const buildModelOneDevice = () =>
    mockSuiteDevice(undefined, {
        major_version: 1,
        minor_version: 12,
        patch_version: 1,
    });

const buildDeviceWithoutClearSigning = (): TrezorDevice =>
    ({
        ...buildUpdatedDevice(),
        unavailableCapabilities: { evmClearSigning: 'no-support' },
    }) as TrezorDevice;
type BuildPrecomposedTransactionParams = {
    isTokenKnown?: boolean;
    to: string;
    token?: TokenInfo;
};

const buildPrecomposedTransaction = ({
    isTokenKnown = true,
    to,
    token,
}: BuildPrecomposedTransactionParams): GeneralPrecomposedTransactionFinal =>
    ({
        outputs: [{ address: to, amount: '1000000' }],
        fee: '21000',
        totalSpent: token ? '1000000' : '1021000',
        feePerByte: '1',
        token,
        useNativeRbf: false,
        isTokenKnown,
    }) as unknown as GeneralPrecomposedTransactionFinal;

const wethToken: TokenInfo = {
    balance: '1000000',
    contract: WETH_MAINNET.toLowerCase(),
    decimals: 18,
    name: 'Wrapped Ether',
    standard: 'ERC20',
    symbol: 'WETH',
};

const usdcToken: TokenInfo = {
    balance: '1000000',
    contract: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
    decimals: 6,
    name: 'USD Coin',
    standard: 'ERC20',
    symbol: 'USDC',
};

const cardanoZeroDecimalsToken = mockAccountToken({
    standard: 'BLOCKFROST',
    contract: `${CARDANO_POLICY_ID}${CARDANO_ONE_ASSET_NAME_HEX}`,
    symbol: 'ONE',
    decimals: 0,
});

const cardanoSixDecimalsToken = mockAccountToken({
    standard: 'BLOCKFROST',
    contract: `${CARDANO_POLICY_ID}${CARDANO_TWO_ASSET_NAME_HEX}`,
    symbol: 'TWO',
    decimals: 6,
});

const buildCardanoAssetOutput = (assetNameBytes: string, amount: string): CardanoOutput => ({
    address: CARDANO_RECIPIENT,
    amount: '1500000',
    tokenBundle: [{ policyId: CARDANO_POLICY_ID, tokenAmounts: [{ assetNameBytes, amount }] }],
});

const buildCardanoPrecomposedTransaction = (
    outputs: CardanoOutput[],
): PrecomposedTransactionCardanoFinal => ({
    type: 'final',
    totalSpent: '3170000',
    fee: '170000',
    feePerByte: '44',
    bytes: 400,
    inputs: [],
    outputs,
    unsignedTx: { body: '', hash: '' },
});

const bitcoinBumpFeeTransaction: PrecomposedTransactionFinalBumpFeeRbf = {
    type: 'final',
    rbfType: 'bump-fee',
    useNativeRbf: true,
    prevTxid: 'previous-txid',
    feeDifference: '300',
    fee: '500',
    feePerByte: '5',
    totalSpent: '100500',
    bytes: 100,
    inputs: [],
    outputs: [
        { address: 'recipient', amount: '100000', script_type: 'PAYTOADDRESS' },
        { address: 'decreased-recipient', amount: '70000', script_type: 'PAYTOADDRESS' },
    ],
    outputsPermutation: [0, 1],
};

describe('isClearSignedEvmTradingSwapTransaction', () => {
    const account = buildEthereumAccount();
    const device = buildUpdatedDevice();

    it('returns true for clear-signed exchange swap transaction', () => {
        const result = isClearSignedEvmTradingSwapTransaction({
            account,
            device,
            precomposedTx: buildPrecomposedTx(LIFI_DIAMOND),
            transactionData: LIFI_SWAP_DATA,
            trading: buildTrading(),
        });

        expect(result).toBe(true);
    });

    it('returns false for clear-signed approve in exchange flow', () => {
        const result = isClearSignedEvmTradingSwapTransaction({
            account,
            device,
            precomposedTx: buildPrecomposedTx('0x0000000000000000000000000000000000001234'),
            transactionData: ERC20_APPROVE_DATA,
            trading: buildTrading(),
        });

        expect(result).toBe(false);
    });

    it('returns false outside trading exchange flow', () => {
        const result = isClearSignedEvmTradingSwapTransaction({
            account,
            device,
            precomposedTx: buildPrecomposedTx('0x0000000000000000000000000000000000001234'),
            transactionData: ERC20_TRANSFER_DATA,
            trading: undefined,
        });

        expect(result).toBe(false);
    });

    it('returns false when device does not support clear signing (e.g. Model One)', () => {
        const deviceWithoutClearSigning: TrezorDevice = {
            ...device,
            unavailableCapabilities: { evmClearSigning: 'no-support' },
        } as TrezorDevice;

        const result = isClearSignedEvmTradingSwapTransaction({
            account,
            device: deviceWithoutClearSigning,
            precomposedTx: buildPrecomposedTx(LIFI_DIAMOND),
            transactionData: LIFI_SWAP_DATA,
            trading: buildTrading(),
        });

        expect(result).toBe(false);
    });
});

describe('isClearSignedWrappedNativeTransaction', () => {
    const account = buildEthereumAccount();
    const device = buildUpdatedDevice();

    it.each([
        { op: 'wrap', transactionData: WETH_DEPOSIT_DATA },
        { op: 'unwrap', transactionData: WETH_WITHDRAW_DATA },
    ])('returns true for a canonical WETH $op', ({ transactionData }) => {
        const result = isClearSignedWrappedNativeTransaction({
            account,
            device,
            precomposedTx: buildPrecomposedTransaction({ to: WETH_MAINNET }),
            transactionData,
        });

        expect(result).toBe(true);
    });

    it('returns false for a wrapped native the firmware does not clear-sign (WBNB on BSC)', () => {
        const result = isClearSignedWrappedNativeTransaction({
            account: buildEthereumAccount({ symbol: bscSymbol }),
            device,
            precomposedTx: buildPrecomposedTransaction({ to: WBNB_BSC }),
            transactionData: WETH_DEPOSIT_DATA,
        });

        expect(result).toBe(false);
    });

    it('returns false when the device cannot clear-sign', () => {
        const result = isClearSignedWrappedNativeTransaction({
            account,
            device: mockSuiteDevice(
                { unavailableCapabilities: { evmClearSigning: 'no-support' } },
                { major_version: 2, minor_version: 8, patch_version: 0 },
            ),
            precomposedTx: buildPrecomposedTransaction({ to: WETH_MAINNET }),
            transactionData: WETH_DEPOSIT_DATA,
        });

        expect(result).toBe(false);
    });

    it.each([
        { version: '2.12.1', firmware: { major_version: 2, minor_version: 12, patch_version: 1 } },
        { version: '2.12.3', firmware: { major_version: 2, minor_version: 12, patch_version: 3 } },
    ])(
        'returns false on fw $version, which advertises clear signing but blind-signs WETH',
        ({ firmware }) => {
            const result = isClearSignedWrappedNativeTransaction({
                // No unavailableCapabilities: evmClearSigning is genuinely available from 2.12.1,
                // yet the WETH definition only ships in 2.12.4.
                account,
                device: mockSuiteDevice(undefined, firmware),
                precomposedTx: buildPrecomposedTransaction({ to: WETH_MAINNET }),
                transactionData: WETH_DEPOSIT_DATA,
            });

            expect(result).toBe(false);
        },
    );

    it('returns false for an unrelated contract call to the WETH address', () => {
        const result = isClearSignedWrappedNativeTransaction({
            account,
            device,
            precomposedTx: buildPrecomposedTransaction({ to: WETH_MAINNET }),
            transactionData: ERC20_TRANSFER_DATA,
        });

        expect(result).toBe(false);
    });
});

describe('getIsClearSignedEvmClaimFlow', () => {
    it('returns true on firmware with the updated ethereum send flow and clear signing', () => {
        expect(getIsClearSignedEvmClaimFlow(buildUpdatedDevice(), 'ethereum')).toBe(true);
    });

    it('returns false on Model One', () => {
        expect(getIsClearSignedEvmClaimFlow(buildModelOneDevice(), 'ethereum')).toBe(false);
    });

    it('returns false when the device cannot clear-sign', () => {
        expect(getIsClearSignedEvmClaimFlow(buildDeviceWithoutClearSigning(), 'ethereum')).toBe(
            false,
        );
    });

    it('returns false outside ethereum', () => {
        expect(getIsClearSignedEvmClaimFlow(buildUpdatedDevice(), 'bitcoin')).toBe(false);
    });
});

describe('constructTransactionReviewOutputs', () => {
    const account = buildEthereumAccount();
    const device = buildUpdatedDevice();

    it('renders the provider and reward tokens for a clear-signed rewards claim', () => {
        const outputs = constructTransactionReviewOutputs({
            account,
            availableRewards: [],
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({ transactionData: YIELD_CLAIM_DATA }),
            precomposedTx: buildPrecomposedTransaction({ to: MERKL_DISTRIBUTOR }),
        });

        expect(outputs).toEqual([
            { type: 'data', value: EARN_YIELD_CLAIM_PROVIDER },
            { type: 'rewards', rewards: [] },
        ]);
    });

    it('renders the contract and raw data rows for a rewards claim on firmware without clear signing', () => {
        const outputs = constructTransactionReviewOutputs({
            account,
            device: buildDeviceWithoutClearSigning(),
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({ transactionData: YIELD_CLAIM_DATA }),
            precomposedTx: buildPrecomposedTransaction({ to: MERKL_DISTRIBUTOR }),
        });

        expect(outputs).toEqual([
            { type: 'data', value: YIELD_CLAIM_DATA },
            { type: 'contract', value: MERKL_DISTRIBUTOR },
        ]);
    });

    it('renders the legacy address and raw data rows for a rewards claim on Model One', () => {
        const outputs = constructTransactionReviewOutputs({
            account,
            device: buildModelOneDevice(),
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({ transactionData: YIELD_CLAIM_DATA }),
            precomposedTx: buildPrecomposedTransaction({ to: MERKL_DISTRIBUTOR }),
        });

        expect(outputs).toEqual([
            { type: 'regular_legacy', value: MERKL_DISTRIBUTOR },
            { type: 'data', value: YIELD_CLAIM_DATA },
        ]);
    });

    it.each(['btc', 'eth'] as const)(
        'renders traded assets before provider for a SLIP-24 sell on %s',
        symbol => {
            const sellAccount = mockWalletAccount({ symbol: asNetworkSymbol(symbol) });
            const trading = buildSellTrading();
            trading.send.symbol = sellAccount.symbol;
            const outputs = constructTransactionReviewOutputs({
                account: sellAccount,
                device,
                decreaseOutputId: undefined,
                precomposedForm: buildFormState({ trading }),
                precomposedTx: buildPrecomposedTransaction({ to: '0x1234' }),
            });

            expect(outputs).toEqual([
                {
                    type: 'traded_assets',
                    value: '',
                    value2: '',
                    send: trading.send,
                    receive: trading.receive,
                    receiveAddress: undefined,
                },
                { type: 'recipient_name', value: 'Banxa' },
            ]);
        },
    );

    it('keeps provider before traded assets for a SLIP-24 exchange', () => {
        const outputs = constructTransactionReviewOutputs({
            account,
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({
                trading: buildTrading({ isSlip24Active: true }),
            }),
            precomposedTx: buildPrecomposedTransaction({ to: '0x1234' }),
        });

        expect(outputs.map(output => output.type)).toEqual(['recipient_name', 'traded_assets']);
    });

    it('renders regular transaction outputs for a sell without SLIP-24', () => {
        const outputs = constructTransactionReviewOutputs({
            account,
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({
                trading: buildSellTrading({ isSlip24Active: false }),
            }),
            precomposedTx: buildPrecomposedTransaction({ to: '0x1234' }),
        });

        expect(outputs).not.toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'recipient_name' }),
                expect.objectContaining({ type: 'traded_assets' }),
            ]),
        );
    });

    it('renders swap-specific outputs only for clear-signed exchange swap', () => {
        const outputs = constructTransactionReviewOutputs({
            account,
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({
                transactionData: LIFI_SWAP_DATA,
                trading: buildTrading(),
            }),
            precomposedTx: buildPrecomposedTransaction({ to: LIFI_DIAMOND, token: usdcToken }),
        });

        expect(outputs).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'recipient_name' }),
                expect.objectContaining({ type: 'swap_intent', value: 'swap' }),
                expect.objectContaining({
                    type: 'traded_assets',
                    receiveAddress: '0x9eA3721B5Bf3b64b4418c38B603154d2D597FAE3',
                }),
            ]),
        );
    });

    it('renders the plain flow on modern firmware that predates clear signing', () => {
        const oldFirmwareDevice = mockSuiteDevice(undefined, {
            major_version: 2,
            minor_version: 11,
            patch_version: 0,
        });

        const outputs = constructTransactionReviewOutputs({
            account,
            device: oldFirmwareDevice,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({
                transactionData: LIFI_SWAP_DATA,
                trading: buildTrading(),
            }),
            precomposedTx: buildPrecomposedTransaction({ to: LIFI_DIAMOND, token: usdcToken }),
        });

        expect(outputs).not.toEqual(
            expect.arrayContaining([expect.objectContaining({ type: 'swap_intent' })]),
        );
    });

    it('omits the receive leg for a partial clear-signed swap (1inch unoswap)', () => {
        const ONEINCH_ROUTER = '0x111111125421cA6dc452d289314280a0f8842A65';
        const UNOSWAP_DATA = `0x83800a8e${'00'.repeat(32 * 4)}`; // unoswap selector

        const outputs = constructTransactionReviewOutputs({
            account,
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({
                transactionData: UNOSWAP_DATA,
                trading: buildTrading(),
            }),
            precomposedTx: buildPrecomposedTransaction({ to: ONEINCH_ROUTER, token: usdcToken }),
        });

        const tradedAssets = outputs.find(o => o.type === 'traded_assets');
        expect(tradedAssets).toBeDefined();
        expect(tradedAssets?.receive).toBeUndefined();
        expect(tradedAssets?.receiveAddress).toBeUndefined();
        expect(outputs).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'swap_intent', value: 'swap' }),
            ]),
        );
    });

    it('does not render swap-specific outputs for approve transaction in exchange flow', () => {
        const outputs = constructTransactionReviewOutputs({
            account,
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({
                transactionData: ERC20_APPROVE_DATA,
                trading: buildTrading(),
            }),
            precomposedTx: buildPrecomposedTransaction({
                to: '0x0000000000000000000000000000000000001234',
                token: usdcToken,
            }),
        });

        expect(outputs).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'contract' }),
                expect.objectContaining({ type: 'approve_data' }),
            ]),
        );
        expect(outputs).not.toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'swap_intent' }),
                expect.objectContaining({ type: 'traded_assets' }),
            ]),
        );
    });

    it.each([
        { stakeType: 'stake', transactionData: STAKE_DATA },
        { stakeType: 'unstake', transactionData: UNSTAKE_DATA },
        { stakeType: 'claim', transactionData: CLAIM_DATA },
    ])(
        'renders a single address output for a clear-signed $stakeType transaction',
        ({ transactionData }) => {
            const outputs = constructTransactionReviewOutputs({
                account,
                device,
                decreaseOutputId: undefined,
                precomposedForm: buildFormState({ transactionData }),
                precomposedTx: buildPrecomposedTransaction({ to: EVERSTAKE_POOL }),
            });

            // The firmware clear-signs staking as one screen plus the amount/fee summary,
            // so any extra output would desynchronize the review steps from the device.
            expect(outputs).toEqual([{ type: 'address', value: EVERSTAKE_POOL }]);
        },
    );

    it('renders a single address output for the stake form without transaction data', () => {
        const stakeFormState: StakeFormState = {
            ...buildFormState({ transactionData: '' }),
            stakeType: 'stake',
        };

        const outputs = constructTransactionReviewOutputs({
            account,
            device,
            decreaseOutputId: undefined,
            precomposedForm: stakeFormState,
            precomposedTx: buildPrecomposedTransaction({ to: EVERSTAKE_POOL }),
        });

        expect(outputs).toEqual([{ type: 'address', value: EVERSTAKE_POOL }]);
    });

    it('renders the generic contract flow for staking on firmware without clear signing', () => {
        // 2.6.0 is the last version before the updated Ethereum send flow.
        const oldFirmwareDevice = mockSuiteDevice(undefined, {
            major_version: 2,
            minor_version: 6,
            patch_version: 0,
        });

        const outputs = constructTransactionReviewOutputs({
            account,
            device: oldFirmwareDevice,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({ transactionData: STAKE_DATA }),
            precomposedTx: buildPrecomposedTransaction({ to: EVERSTAKE_POOL }),
        });

        expect(outputs).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'data', value: STAKE_DATA }),
                expect.objectContaining({ type: 'contract', value: EVERSTAKE_POOL }),
            ]),
        );
    });

    it.each([
        { transactionData: ERC20_APPROVE_DATA, transactionType: 'approve' },
        { transactionData: ERC20_REVOKE_DATA, transactionType: 'revoke' },
    ])(
        'does not render unknown token contract before supported $transactionType rows',
        ({ transactionData }) => {
            const outputs = constructTransactionReviewOutputs({
                account,
                decreaseOutputId: undefined,
                device,
                precomposedForm: buildFormState({
                    transactionData,
                }),
                precomposedTx: buildPrecomposedTransaction({
                    isTokenKnown: false,
                    to: '0x0000000000000000000000000000000000001234',
                    token: usdcToken,
                }),
                vaultName: 'USDC Vault',
            });

            expect(outputs).toEqual([
                expect.objectContaining({ type: 'address' }),
                expect.objectContaining({ type: 'contract', value: 'USDC Vault' }),
                expect.objectContaining({ type: 'approve_data' }),
            ]);
            expect(outputs).not.toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        type: 'contract',
                        value: usdcToken.contract,
                    }),
                ]),
            );
        },
    );

    it.each([
        { op: 'wrap', transactionData: WETH_DEPOSIT_DATA },
        { op: 'unwrap', transactionData: WETH_WITHDRAW_DATA },
    ])('mirrors the four device screens for a clear-signed WETH $op', ({ transactionData, op }) => {
        const outputs = constructTransactionReviewOutputs({
            account,
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({ transactionData }),
            precomposedTx: buildPrecomposedTransaction({
                to: WETH_MAINNET,
                // An unwrap review carries the WETH token; the amount row must still be
                // native, matching the device's AmountFormatter.
                token: op === 'unwrap' ? wethToken : undefined,
            }),
        });

        // `confirm_ethereum_clear_signing` walks provider → intent → amount → summary. The
        // summary is the review's own total row, so three outputs precede it.
        expect(outputs).toEqual([
            { type: 'recipient_name', value: 'WETH' },
            { type: 'contract_intent', value: '' },
            { type: 'amount', value: '1000000' },
        ]);
        // No token on the amount row: wrapping is 1:1 and the device prints ETH both ways.
        expect(outputs[2]).not.toHaveProperty('token');
    });

    it('renders the blind-signing rows for a WETH wrap on firmware without clear signing', () => {
        const outputs = constructTransactionReviewOutputs({
            account,
            device: mockSuiteDevice(
                { unavailableCapabilities: { evmClearSigning: 'update-required' } },
                { major_version: 2, minor_version: 8, patch_version: 0 },
            ),
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({ transactionData: WETH_DEPOSIT_DATA }),
            precomposedTx: buildPrecomposedTransaction({ to: WETH_MAINNET }),
        });

        expect(outputs).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'data', value: WETH_DEPOSIT_DATA }),
                expect.objectContaining({ type: 'contract', value: WETH_MAINNET }),
            ]),
        );
        expect(outputs).not.toEqual(
            expect.arrayContaining([expect.objectContaining({ type: 'contract_intent' })]),
        );
    });

    describe('connect transfer of a token without a firmware definition', () => {
        const recipient = '0x000000000000000000000000000000000000abcd';
        const transferAmount = '1500000';
        const transactionData = `a9059cbb${recipient.slice(2).padStart(64, '0')}${BigInt(
            transferAmount,
        )
            .toString(16)
            .padStart(64, '0')}`;
        const precomposedTx = getPrecomposedTxWithAccountToken({
            precomposedTx: {
                type: 'final',
                inputs: [],
                outputsPermutation: [0],
                outputs: [
                    { address: usdcToken.contract, amount: '0', script_type: 'PAYTOADDRESS' },
                ],
                totalSpent: '42000',
                fee: '42000',
                feePerByte: '20',
                bytes: 0,
                max: undefined,
                isTokenKnown: false,
            },
            contract: usdcToken.contract,
            data: transactionData,
            accountTokens: [usdcToken],
        });

        it('renders it like an unknown-token send', () => {
            const outputs = constructTransactionReviewOutputs({
                account,
                device,
                decreaseOutputId: undefined,
                precomposedForm: buildFormState({ transactionData }),
                precomposedTx,
            });

            expect(outputs).toEqual([
                { type: 'contract', value: usdcToken.contract },
                { type: 'address', value: recipient },
            ]);
        });

        it('shows the decoded recipient on pre-2.6.0 firmware', () => {
            const outputs = constructTransactionReviewOutputs({
                account,
                device: mockSuiteDevice(undefined, {
                    major_version: 2,
                    minor_version: 5,
                    patch_version: 3,
                }),
                decreaseOutputId: undefined,
                precomposedForm: buildFormState({ transactionData }),
                precomposedTx,
            });

            expect(outputs).toEqual(
                expect.arrayContaining([{ type: 'regular_legacy', value: recipient }]),
            );
        });
    });

    it('treats plain 0x calldata as a regular transfer', () => {
        const recipient = '0x000000000000000000000000000000000000abcd';
        const outputs = constructTransactionReviewOutputs({
            account,
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({ transactionData: '0x' }),
            precomposedTx: buildPrecomposedTransaction({ to: recipient }),
        });

        expect(outputs).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'address', value: recipient }),
            ]),
        );
        expect(outputs).not.toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'contract', value: recipient }),
            ]),
        );
        expect(outputs).not.toEqual(
            expect.arrayContaining([expect.objectContaining({ type: 'data', value: '0x' })]),
        );
    });

    it('keeps the raw data row for a wrapped native the firmware does not clear-sign (WBNB on BSC)', () => {
        const outputs = constructTransactionReviewOutputs({
            account: buildEthereumAccount({ symbol: bscSymbol }),
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({ transactionData: WETH_DEPOSIT_DATA }),
            precomposedTx: buildPrecomposedTransaction({ to: WBNB_BSC }),
        });

        expect(outputs).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: 'data', value: WETH_DEPOSIT_DATA }),
            ]),
        );
    });

    it('renders one tron-vote line per representative with its own vote count', () => {
        const outputs = constructTransactionReviewOutputs({
            account: mockWalletAccount({ symbol: asNetworkSymbol('trx') }),
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState({
                tronStaking: {
                    kind: 'vote',
                    votes: '46',
                    allocations: [
                        { address: TRON_REPRESENTATIVE_A, votes: '16' },
                        { address: TRON_REPRESENTATIVE_B, votes: '30' },
                    ],
                },
            }),
            precomposedTx: buildPrecomposedTransaction({ to: TRON_REPRESENTATIVE_A }),
        });

        expect(outputs).toEqual([
            { type: 'tron-vote', value: TRON_REPRESENTATIVE_A, value2: '16' },
            { type: 'tron-vote', value: TRON_REPRESENTATIVE_B, value2: '30' },
        ]);
    });

    describe.each([
        { flow: 'updated', bitcoinDevice: buildUpdatedDevice() },
        { flow: 'legacy', bitcoinDevice: buildModelOneDevice() },
    ])('Bitcoin in the $flow flow', ({ bitcoinDevice }) => {
        const bitcoinAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

        it('renders the replaced transaction and the new fee of a fee bump', () => {
            const outputs = constructTransactionReviewOutputs({
                account: bitcoinAccount,
                device: bitcoinDevice,
                decreaseOutputId: undefined,
                precomposedForm: buildFormState(),
                precomposedTx: bitcoinBumpFeeTransaction,
            });

            expect(outputs).toEqual([
                { type: 'txid', value: 'previous-txid' },
                { type: 'fee-replace', value: '300', value2: '500' },
            ]);
        });

        it('renders the decreased output of a fee bump before the new fee', () => {
            const outputs = constructTransactionReviewOutputs({
                account: bitcoinAccount,
                device: bitcoinDevice,
                decreaseOutputId: 1,
                precomposedForm: buildFormState(),
                precomposedTx: bitcoinBumpFeeTransaction,
            });

            expect(outputs).toEqual([
                { type: 'txid', value: 'previous-txid' },
                {
                    type: 'reduce-output',
                    label: 'decreased-recipient',
                    value: '300',
                    value2: '70000',
                },
                { type: 'fee-replace', value: '300', value2: '500' },
            ]);
        });

        it.each([
            { form: { bitcoinLocktimeBlockHeight: '900000' }, locktime: '900000' },
            { form: { bitcoinLocktimeDatetime: '08/07/2025 12:00:00' }, locktime: '1751976000' },
        ])('renders the locktime of $form', ({ form, locktime }) => {
            const outputs = constructTransactionReviewOutputs({
                account: bitcoinAccount,
                device: bitcoinDevice,
                decreaseOutputId: undefined,
                precomposedForm: buildFormState(form),
                precomposedTx: buildPrecomposedTransaction({ to: 'recipient' }),
            });

            expect(outputs).toContainEqual({ type: 'locktime', value: locktime });
        });
    });

    it('keeps two Cardano assets sent to one recipient apart by their own contracts', () => {
        const outputs = constructTransactionReviewOutputs({
            account: mockWalletAccount({
                symbol: asNetworkSymbol('ada'),
                tokens: [cardanoZeroDecimalsToken, cardanoSixDecimalsToken],
            }),
            device,
            decreaseOutputId: undefined,
            precomposedForm: buildFormState(),
            precomposedTx: buildCardanoPrecomposedTransaction([
                buildCardanoAssetOutput(CARDANO_ONE_ASSET_NAME_HEX, '1'),
                buildCardanoAssetOutput(CARDANO_TWO_ASSET_NAME_HEX, '1234567'),
            ]),
        });

        expect(outputs).toEqual([
            { type: 'regular_legacy', value: CARDANO_RECIPIENT },
            {
                type: 'amount',
                label: CARDANO_RECIPIENT,
                value: '1',
                token: {
                    standard: 'BLOCKFROST',
                    contract: cardanoZeroDecimalsToken.contract,
                    balance: '1',
                    symbol: 'ONE',
                    decimals: 0,
                },
            },
            { type: 'regular_legacy', value: CARDANO_RECIPIENT },
            {
                type: 'amount',
                label: CARDANO_RECIPIENT,
                value: '1234567',
                token: {
                    standard: 'BLOCKFROST',
                    contract: cardanoSixDecimalsToken.contract,
                    balance: '1234567',
                    symbol: 'TWO',
                    decimals: 6,
                },
            },
        ]);
    });
});

describe('isDeviceReviewOnlyTransaction', () => {
    const buildTx = (overrides: Record<string, unknown> = {}): GeneralPrecomposedTransaction =>
        ({
            type: 'final',
            totalSpent: '1000000000',
            fee: '5000',
            ...overrides,
        }) as unknown as GeneralPrecomposedTransaction;

    it('returns false when there is no transaction', () => {
        expect(isDeviceReviewOnlyTransaction(undefined)).toBe(false);
    });

    it('returns false for a transaction without the flag', () => {
        expect(isDeviceReviewOnlyTransaction(buildTx())).toBe(false);
    });

    it('returns false for a transaction Suite can review step by step', () => {
        expect(isDeviceReviewOnlyTransaction(buildTx({ isDeviceReviewOnly: false }))).toBe(false);
    });

    it('returns true for a transaction reviewed on the device only', () => {
        expect(isDeviceReviewOnlyTransaction(buildTx({ isDeviceReviewOnly: true }))).toBe(true);
    });
});
