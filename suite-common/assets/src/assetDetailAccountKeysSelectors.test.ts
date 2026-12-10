import { deviceInitialState } from '@suite-common/device';
import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { testMocks } from '@suite-common/test-utils';
import { type TokenAddress } from '@suite-common/tokens';
import {
    fiatRatesInitialState,
    getWalletAssetKey,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type StaticSessionId } from '@trezor/device-utils';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import {
    type AssetDetailState,
    selectWalletAccountKeysByAssetKey,
    selectWalletAssetAccountKeys,
    selectWalletAssetCandidateAccountKeys,
    selectWalletAssetHoldingAccounts,
} from './assetDetailAccountKeysSelectors';
import { type AssetTableState } from './homeAssetTableSelectors';

const ALICE = 'aliceWallet@device:0' as StaticSessionId;
const BOB = 'bobWallet@device:1' as StaticSessionId;

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');

const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as TokenAddress;
const SPAM_TOKEN = '0x0000000000000000000000000000000000000bad' as TokenAddress;

type MockAccountParams = {
    deviceState?: StaticSessionId;
    symbol?: NetworkSymbol;
    index?: number;
    isVisible?: boolean;
    isFailed?: boolean;
    balance?: string;
    tokens?: { contract: TokenAddress; balance: string }[];
};

const mockAccount = ({
    deviceState = ALICE,
    symbol = ETH,
    index = 0,
    isVisible = true,
    isFailed = false,
    balance = '0',
    tokens = [],
}: MockAccountParams = {}): Account =>
    mockWalletAccount(
        {
            symbol,
            deviceState,
            index,
            descriptor: asAccountDescriptor(`descriptor${index}`),
            visible: isVisible,
            balance,
            formattedBalance: balance,
            tokens: tokens.map(token => mockAccountToken(token)),
        },
        undefined,
        isFailed ? { failed: true, error: 'backend down' } : undefined,
    );

type MockTokenTransferParams = {
    txid: string;
    contract: TokenAddress;
    amount: string;
};

const mockTokenTransfer = ({ txid, contract, amount }: MockTokenTransferParams) =>
    testMocks.getWalletTransaction({
        txid,
        symbol: ETH,
        type: 'recv',
        amount: '0',
        fee: '0',
        blockHeight: 100,
        blockTime: 1700000000,
        targets: [],
        tokens: [
            {
                contract,
                amount,
                type: 'recv',
                standard: 'ERC20',
                decimals: 6,
                from: '0xsender',
                to: '0xrecipient',
            },
        ],
    });

type CreateStateParams = {
    accounts: Account[];
    transactions?: Record<string, WalletAccountTransaction[]>;
    txsMarkedAsNotScam?: Record<string, string[]>;
};

const tokenDefinition = (data: TokenAddress[]) => ({
    data,
    hide: [],
    show: [],
    error: false,
    isLoading: false,
});

const createState = ({
    accounts,
    transactions = {},
    txsMarkedAsNotScam = {},
}: CreateStateParams): AssetDetailState => ({
    earn: { staking: mockStakingState() },
    device: {
        ...deviceInitialState,
        selectedDevice: mockSuiteDevice({ state: { staticSessionId: ALICE } }),
    },
    wallet: {
        accounts,
        transactions: { ...transactionsInitialState, transactions, phishing: txsMarkedAsNotScam },
        fiat: fiatRatesInitialState,
        phishing: { dustPhishing: { isEnabled: false, dustThreshold: '0' } },
    },
    tokenDefinitions: { [ETH]: { coin: tokenDefinition([USDC]) } },
});

describe('selectWalletAssetAccountKeys', () => {
    it('takes every visible account of the network on the selected device for a coin', () => {
        const emptyEthereum = mockAccount({ index: 1 });
        const state = createState({
            accounts: [
                mockAccount(),
                emptyEthereum,
                mockAccount({ index: 2, isVisible: false }),
                mockAccount({ symbol: BTC }),
                mockAccount({ deviceState: BOB }),
            ],
        });

        expect(selectWalletAssetAccountKeys(state, ETH)).toEqual([
            mockAccount().key,
            emptyEthereum.key,
        ]);
    });

    it('takes the accounts holding a token', () => {
        const holder = mockAccount({ tokens: [{ contract: USDC, balance: '1' }] });
        const state = createState({ accounts: [holder, mockAccount({ index: 1 })] });

        expect(selectWalletAssetAccountKeys(state, ETH, USDC)).toEqual([holder.key]);
    });

    it('takes an emptied account of a recognized token even without loaded transfers', () => {
        const emptied = mockAccount({ tokens: [{ contract: USDC, balance: '0' }] });
        const state = createState({ accounts: [emptied, mockAccount({ index: 1 })] });

        expect(selectWalletAssetAccountKeys(state, ETH, USDC)).toEqual([emptied.key]);
    });

    it('takes an emptied account of a recognized token with a genuine transfer loaded', () => {
        const emptied = mockAccount({ tokens: [{ contract: USDC, balance: '0' }] });
        const state = createState({
            accounts: [emptied],
            transactions: {
                [emptied.key]: [mockTokenTransfer({ txid: 'a', contract: USDC, amount: '5' })],
            },
        });

        expect(selectWalletAssetAccountKeys(state, ETH, USDC)).toEqual([emptied.key]);
    });

    it('leaves out an emptied account of an unrecognized token without a genuine transfer', () => {
        const airdropped = mockAccount({ tokens: [{ contract: SPAM_TOKEN, balance: '0' }] });
        const state = createState({ accounts: [airdropped] });

        expect(selectWalletAssetAccountKeys(state, ETH, SPAM_TOKEN)).toEqual([]);
    });

    it('leaves out an emptied account of a recognized token whose loaded transfers are all phishing', () => {
        const poisoned = mockAccount({ tokens: [{ contract: USDC, balance: '0' }] });
        const state = createState({
            accounts: [poisoned],
            transactions: {
                [poisoned.key]: [mockTokenTransfer({ txid: 'zero', contract: USDC, amount: '0' })],
            },
        });

        expect(selectWalletAssetAccountKeys(state, ETH, USDC)).toEqual([]);
    });

    it('leaves out an emptied token account whose only transfers are phishing', () => {
        const spammed = mockAccount({ tokens: [{ contract: SPAM_TOKEN, balance: '0' }] });
        const state = createState({
            accounts: [spammed],
            transactions: {
                [spammed.key]: [
                    mockTokenTransfer({ txid: 'zero', contract: SPAM_TOKEN, amount: '0' }),
                    mockTokenTransfer({ txid: 'fake', contract: SPAM_TOKEN, amount: '1' }),
                ],
            },
        });

        expect(selectWalletAssetAccountKeys(state, ETH, SPAM_TOKEN)).toEqual([]);
    });

    it('takes a phishing transfer the user marked as not a scam', () => {
        const spammed = mockAccount({ tokens: [{ contract: SPAM_TOKEN, balance: '0' }] });
        const state = createState({
            accounts: [spammed],
            transactions: {
                [spammed.key]: [
                    mockTokenTransfer({ txid: 'fake', contract: SPAM_TOKEN, amount: '1' }),
                ],
            },
            txsMarkedAsNotScam: { [spammed.key]: ['fake'] },
        });

        expect(selectWalletAssetAccountKeys(state, ETH, SPAM_TOKEN)).toEqual([spammed.key]);
    });

    it('hands back the same keys while the asset accounts stay the same', () => {
        const accounts = [mockAccount(), mockAccount({ index: 1 })];

        expect(selectWalletAssetAccountKeys(createState({ accounts }), ETH)).toBe(
            selectWalletAssetAccountKeys(createState({ accounts: [...accounts] }), ETH),
        );
    });
});

describe('selectWalletAssetHoldingAccounts', () => {
    it('leaves out an account of the coin with nothing on it', () => {
        const funded = mockAccount({ balance: '1000' });
        const state = createState({ accounts: [funded, mockAccount({ index: 1 })] });

        expect(selectWalletAssetHoldingAccounts(state, ETH)).toEqual([funded]);
    });

    it('leaves out an account that emptied the token, though its history is listed', () => {
        const holder = mockAccount({ tokens: [{ contract: USDC, balance: '1' }] });
        const emptied = mockAccount({ index: 1, tokens: [{ contract: USDC, balance: '0' }] });
        const state = createState({ accounts: [holder, emptied] });

        expect(selectWalletAssetAccountKeys(state, ETH, USDC)).toEqual([holder.key, emptied.key]);
        expect(selectWalletAssetHoldingAccounts(state, ETH, USDC)).toEqual([holder]);
    });

    it('does not count the coin an account holds as holding its token', () => {
        const state = createState({ accounts: [mockAccount({ balance: '1000' })] });

        expect(selectWalletAssetHoldingAccounts(state, ETH, USDC)).toEqual([]);
    });
});

describe('selectWalletAssetCandidateAccountKeys', () => {
    it('takes every account listing the token, whatever its balance or transfers', () => {
        const holder = mockAccount({ tokens: [{ contract: USDC, balance: '1' }] });
        const emptied = mockAccount({ index: 1, tokens: [{ contract: USDC, balance: '0' }] });
        const state = createState({ accounts: [holder, emptied, mockAccount({ index: 2 })] });

        expect(selectWalletAssetCandidateAccountKeys(state, ETH, USDC)).toEqual([
            holder.key,
            emptied.key,
        ]);
    });

    it('leaves out an account that failed to load', () => {
        const state = createState({
            accounts: [mockAccount(), mockAccount({ index: 1, isFailed: true })],
        });

        expect(selectWalletAssetCandidateAccountKeys(state, ETH)).toEqual([mockAccount().key]);
    });
});

const createAssetTableState = (accounts: Account[]) => {
    const state = createState({ accounts });

    return {
        ...state,
        networks: { [ETH]: { symbol: ETH, name: 'Ethereum' } },
        wallet: {
            ...state.wallet,
            settings: {
                enabledNetworks: [ETH],
                localCurrency: 'usd',
                areHomeAssetSmallBalancesShown: true,
                homeAssetsTableGrouping: 'default',
            },
        },
    } as unknown as AssetDetailState & AssetTableState;
};

describe('selectWalletAccountKeysByAssetKey', () => {
    it('takes the emptied accounts of a recognized token no account holds anymore', () => {
        const emptied = mockAccount({ tokens: [{ contract: USDC, balance: '0' }] });
        const state = createAssetTableState([emptied, mockAccount({ index: 1 })]);
        const usdcKey = getWalletAssetKey({
            deviceState: ALICE,
            networkSymbol: ETH,
            contractAddress: USDC,
        });

        expect(selectWalletAccountKeysByAssetKey(state, usdcKey)).toEqual([emptied.key]);
    });

    it('takes no accounts for an asset the wallet does not have', () => {
        const state = createAssetTableState([mockAccount()]);
        const usdcKey = getWalletAssetKey({
            deviceState: ALICE,
            networkSymbol: ETH,
            contractAddress: USDC,
        });

        expect(selectWalletAccountKeysByAssetKey(state, usdcKey)).toEqual([]);
    });
});
