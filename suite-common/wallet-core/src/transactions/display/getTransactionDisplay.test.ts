import { testMocks } from '@suite-common/test-utils';
import { type TokenInfo, type TokenTransfer } from '@trezor/blockchain-link-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getTransactionDisplay } from './getTransactionDisplay';

const ACCOUNT_ADDRESS = '0x73d0385F4d8E00C5e6504C6030F47BF6212736A8';
const USDC_CONTRACT = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const WSTETH_CONTRACT = '0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0';
const WETH_CONTRACT = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';
const LIDO_STAKING_ROUTER = '0xa88f0329c2c4ce51ba3fc619bbf44efe7120dd0d';
const UNISWAP_ROUTER = '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45';
const INCH_ROUTER = '0x111111125421ca6dc452d289314280a0f8842a65';
const EVERSTAKE_POOL = '0xD523794C879D9eC028960a231F866758e405bE34';

const APPROVE_SELECTOR = '0x095ea7b3';
const UINT256_MAX = 'f'.repeat(64);

const padWord = (hex: string) => hex.replace('0x', '').padStart(64, '0');

const getApproveCalldata = (spender: string, amountWord: string) =>
    `${APPROVE_SELECTOR}${padWord(spender)}${amountWord}`;

const USDC: TokenInfo = {
    standard: 'ERC20',
    contract: USDC_CONTRACT,
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
};

type MockTokenTransferParams = Pick<TokenTransfer, 'type' | 'amount' | 'contract' | 'symbol'> & {
    decimals?: number;
};

const mockTokenTransfer = ({ decimals = 18, ...transfer }: MockTokenTransferParams) => ({
    standard: 'ERC20' as const,
    from: ACCOUNT_ADDRESS,
    to: ACCOUNT_ADDRESS,
    decimals,
    ...transfer,
});

type MockEvmTransactionParams = Partial<WalletAccountTransaction> & {
    to: string;
    data?: string;
    methodId?: string;
};

const mockEvmTransaction = ({
    to,
    data,
    methodId,
    amount = '0',
    ...transaction
}: MockEvmTransactionParams) =>
    testMocks.getWalletTransaction({
        symbol: asNetworkSymbol('eth'),
        type: 'sent',
        amount,
        fee: '12187800000000',
        targets: [{ n: 0, addresses: [to], isAddress: true, amount }],
        details: {
            vin: [{ n: 0, addresses: [ACCOUNT_ADDRESS], isAddress: true, isAccountOwned: true }],
            vout: [{ n: 0, addresses: [to], isAddress: true }],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
        ethereumSpecific: {
            status: 1,
            nonce: 7,
            gasLimit: 21000,
            data,
            parsedData: methodId ? { methodId, name: 'Stake ETH' } : undefined,
        },
        ...transaction,
    });

describe(getTransactionDisplay.name, () => {
    it('shows a received and a sent transaction with a signed amount of its coin', () => {
        const received = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({ type: 'recv', amount: '1250000' }),
        });
        const sent = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({ type: 'sent', amount: '5000000' }),
        });

        expect(received).toMatchObject({
            kind: 'received',
            icon: 'arrowDown',
            intent: 'neutral',
            amountTreatment: 'signed',
            badgeAsset: { networkSymbol: 'btc' },
            amountLines: [{ amount: '0.0125', sign: 'positive' }],
        });
        expect(sent).toMatchObject({
            kind: 'sent',
            icon: 'arrowUp',
            amountLines: [{ amount: '0.05', sign: 'negative' }],
        });
    });

    it('shows a transaction sent to self with the moved amount unsigned', () => {
        const display = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                type: 'self',
                amount: '2000',
                targets: [{ n: 0, addresses: ['bc1qself'], isAddress: true, amount: '20000000' }],
            }),
        });

        expect(display).toMatchObject({
            kind: 'sentToSelf',
            icon: 'arrowURightDown',
            amountTreatment: 'neutral',
            amountLines: [{ amount: '0.2', sign: 'neutral' }],
        });
    });

    it('names an EVM transfer of nothing to the account itself a cancellation', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({ to: ACCOUNT_ADDRESS, type: 'self', amount: '0' }),
        });

        expect(display).toMatchObject({
            kind: 'cancelled',
            amountLines: [],
            amountTreatment: 'hidden',
        });
    });

    it('lists what a swap received before what it paid and badges the received asset', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: UNISWAP_ROUTER,
                amount: '500000000000000000',
                tokens: [
                    mockTokenTransfer({
                        type: 'recv',
                        amount: '1640000000',
                        contract: USDC_CONTRACT,
                        symbol: 'USDC',
                        decimals: 6,
                    }),
                ],
            }),
        });

        expect(display).toMatchObject({
            kind: 'swap',
            icon: 'arrowsDownUp',
            protocol: 'Uniswap V3 Router',
            badgeAsset: { networkSymbol: 'eth', contractAddress: USDC_CONTRACT, symbol: 'USDC' },
            amountLines: [
                { amount: '1640', sign: 'positive' },
                { amount: '0.5', sign: 'negative' },
            ],
        });
    });

    it('classifies a WETH withdrawal as an unwrap', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: WETH_CONTRACT,
                data: `0x2e1a7d4d${padWord('0xde0b6b3a7640000')}`,
                tokens: [
                    mockTokenTransfer({
                        type: 'sent',
                        amount: '1000000000000000000',
                        contract: WETH_CONTRACT,
                        symbol: 'WETH',
                    }),
                ],
                internalTransfers: [
                    {
                        type: 'recv',
                        amount: '1000000000000000000',
                        from: WETH_CONTRACT,
                        to: ACCOUNT_ADDRESS,
                    },
                ],
            }),
        });

        expect(display).toMatchObject({
            kind: 'unwrap',
            icon: 'arrowsDownUp',
            badgeAsset: { networkSymbol: 'eth' },
            amountLines: [
                { amount: '1', sign: 'positive' },
                { amount: '1', sign: 'negative' },
            ],
        });
    });

    it('adds the wrapped leg of a wrap the backend reports no token transfer for', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: WETH_CONTRACT,
                amount: '1000000000000000000',
                data: '0xd0e30db0',
            }),
        });

        expect(display).toMatchObject({
            kind: 'wrap',
            badgeAsset: { networkSymbol: 'eth', contractAddress: WETH_CONTRACT },
            amountLines: [
                {
                    asset: { contractAddress: WETH_CONTRACT },
                    amount: '1',
                    sign: 'positive',
                    isDerived: true,
                },
                { asset: { networkSymbol: 'eth' }, amount: '1', sign: 'negative' },
            ],
        });
    });

    it('adds the wrapped leg of an unwrap from its calldata', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: WETH_CONTRACT,
                data: `0x2e1a7d4d${padWord('0xde0b6b3a7640000')}`,
                internalTransfers: [
                    {
                        type: 'recv',
                        amount: '1000000000000000000',
                        from: WETH_CONTRACT,
                        to: ACCOUNT_ADDRESS,
                    },
                ],
            }),
        });

        expect(display).toMatchObject({
            kind: 'unwrap',
            badgeAsset: { networkSymbol: 'eth' },
            amountLines: [
                { asset: { networkSymbol: 'eth' }, amount: '1', sign: 'positive' },
                {
                    asset: { contractAddress: WETH_CONTRACT },
                    amount: '1',
                    sign: 'negative',
                    isDerived: true,
                },
            ],
        });
    });

    it('shows an Everstake stake as staking that leaves the balance', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: EVERSTAKE_POOL,
                amount: '10000000000000000',
                methodId: '0x3a29dbae',
            }),
        });

        expect(display).toMatchObject({
            kind: 'stake',
            icon: 'piggyBank',
            protocol: 'Everstake',
            method: 'Stake ETH',
            amountLines: [{ amount: '0.01', sign: 'negative' }],
        });
    });

    it('classifies a Lido deposit as staking, not as the swap it resembles', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: LIDO_STAKING_ROUTER,
                amount: '100000000000000',
                tokens: [
                    mockTokenTransfer({
                        type: 'recv',
                        amount: '80662800000000',
                        contract: WSTETH_CONTRACT,
                        symbol: 'wstETH',
                    }),
                ],
            }),
        });

        expect(display).toMatchObject({
            kind: 'stake',
            icon: 'piggyBank',
            protocol: 'Lido',
            badgeAsset: { contractAddress: WSTETH_CONTRACT, symbol: 'wstETH' },
            amountLines: [
                { amount: '0.0000806628', sign: 'positive' },
                { amount: '0.0001', sign: 'negative' },
            ],
        });
    });

    it('shows a Solana unstake with an unsigned amount, as nothing arrives until the claim', () => {
        const display = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('sol'),
                type: 'self',
                amount: '5000',
                targets: [],
                solanaSpecific: {
                    status: 'confirmed',
                    stakeOperation: { type: 'unstake', amount: '10000000000' },
                },
            }),
        });

        expect(display).toMatchObject({
            kind: 'unstake',
            icon: 'piggyBank',
            amountTreatment: 'neutral',
            amountLines: [{ amount: '10', sign: 'neutral' }],
        });
    });

    it('shows only the signed deposit of a Cardano stake registration', () => {
        const display = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('ada'),
                type: 'self',
                amount: '170000',
                cardanoSpecific: { subtype: 'stake_registration', deposit: '2000000' },
            }),
        });

        expect(display).toMatchObject({
            kind: 'stake',
            amountTreatment: 'hidden',
            amountLines: [{ amount: '2', sign: 'negative' }],
        });
    });

    it('shows a Cardano rewards withdrawal as a claim that arrives', () => {
        const display = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('ada'),
                type: 'self',
                cardanoSpecific: { subtype: 'withdrawal', withdrawal: '3500000' },
            }),
        });

        expect(display).toMatchObject({
            kind: 'claim',
            amountLines: [{ amount: '3.5', sign: 'positive' }],
        });
    });

    it('shows votes without an amount', () => {
        const governance = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('ada'),
                type: 'self',
                cardanoSpecific: { subtype: 'governance_delegation' },
            }),
        });
        const tronVote = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('trx'),
                type: 'sent',
                amount: '0',
                targets: [],
                tronSpecific: {
                    contractType: 'VoteWitnessContract',
                    votes: [{ count: '60' }, { count: '40' }],
                },
            }),
        });

        expect(governance).toMatchObject({ kind: 'vote', icon: 'piggyBank', amountLines: [] });
        expect(tronVote).toMatchObject({ kind: 'vote', tronVotes: '100', amountLines: [] });
    });

    it('classifies Tron freezing and unfreezing as staking', () => {
        const freeze = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('trx'),
                type: 'sent',
                amount: '100000000',
                tronSpecific: { contractType: 'FreezeBalanceV2Contract', stakeAmount: '100000000' },
            }),
        });
        const unfreeze = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('trx'),
                type: 'sent',
                amount: '0',
                targets: [],
                tronSpecific: {
                    contractType: 'UnfreezeBalanceV2Contract',
                    unstakeAmount: '50000000',
                },
            }),
        });

        expect(freeze).toMatchObject({
            kind: 'stake',
            amountLines: [{ amount: '100', sign: 'negative' }],
        });
        expect(unfreeze).toMatchObject({
            kind: 'unstake',
            amountLines: [{ amount: '50', sign: 'neutral' }],
        });
    });

    it('shows an unlimited approval as an unsigned allowance of the approved token', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: USDC_CONTRACT,
                data: getApproveCalldata(INCH_ROUTER, UINT256_MAX),
            }),
            accountTokens: [USDC],
        });

        expect(display).toMatchObject({
            kind: 'approve',
            icon: 'fileCode',
            protocol: '1inch Aggregation Router V6',
            amountTreatment: 'neutral',
            badgeAsset: { contractAddress: USDC_CONTRACT, symbol: 'USDC' },
            amountLines: [{ sign: 'neutral', isUnlimited: true }],
        });
    });

    it('formats a limited allowance with the decimals of the token and a revoke as zero', () => {
        const approve = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: USDC_CONTRACT,
                data: getApproveCalldata(INCH_ROUTER, padWord('0x1dcd6500')),
            }),
            accountTokens: [USDC],
        });
        const revoke = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: USDC_CONTRACT,
                data: getApproveCalldata(INCH_ROUTER, padWord('0x0')),
            }),
            accountTokens: [USDC],
        });

        expect(approve.amountLines).toMatchObject([{ amount: '500', sign: 'neutral' }]);
        expect(revoke).toMatchObject({
            kind: 'revoke',
            amountLines: [{ amount: '0', sign: 'neutral' }],
        });
    });

    it('shows a contract call and a deployment without an amount', () => {
        const contractCall = getTransactionDisplay({
            transaction: mockEvmTransaction({ to: UNISWAP_ROUTER, data: '0xabcdef12' }),
        });
        const deployment = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('eth'),
                type: 'contract',
                amount: '0',
                targets: [],
                ethereumSpecific: {
                    status: 1,
                    nonce: 1,
                    gasLimit: 900000,
                    createdContract: '0x5fbdb2315678afecb367f032d93f642f64180aa3',
                },
            }),
        });

        expect(contractCall).toMatchObject({
            kind: 'contractCall',
            icon: 'fileCode',
            amountLines: [],
            badgeAsset: { networkSymbol: 'eth' },
        });
        expect(deployment).toMatchObject({
            kind: 'contractDeployment',
            icon: 'fileCode',
            amountLines: [],
        });
    });

    it('signs a coinjoin by its net amount', () => {
        const display = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                type: 'joint',
                amount: '-30000',
                targets: [],
            }),
        });

        expect(display).toMatchObject({
            kind: 'coinjoin',
            icon: 'shuffle',
            amountLines: [{ amount: '0.0003', sign: 'negative' }],
        });
    });

    it('shows an unknown transaction without an amount', () => {
        const display = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({
                symbol: asNetworkSymbol('xrp'),
                type: 'unknown',
                amount: '0',
                targets: [],
            }),
        });

        expect(display).toMatchObject({ kind: 'unknown', icon: 'questionSimple', amountLines: [] });
    });

    it('strikes through the amount a failed transaction was meant to move', () => {
        const display = getTransactionDisplay({
            transaction: mockEvmTransaction({
                to: UNISWAP_ROUTER,
                type: 'failed',
                amount: '100000000000000000',
            }),
        });

        expect(display).toMatchObject({
            kind: 'failed',
            icon: 'x',
            intent: 'critical',
            amountTreatment: 'struckThrough',
            amountLines: [{ amount: '0.1', sign: 'neutral', isStruckThrough: true }],
        });
    });

    it('keeps the kind of a suspicious transaction and replaces its icon and badge', () => {
        const display = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({ type: 'recv', amount: '0' }),
            isSuspicious: true,
        });

        expect(display).toMatchObject({
            kind: 'received',
            icon: 'ghost',
            intent: 'critical',
            isSuspicious: true,
        });
        expect(display.badgeAsset).toBeUndefined();
    });

    it('marks a transaction without a block as pending and keeps its kind', () => {
        const display = getTransactionDisplay({
            transaction: testMocks.getWalletTransaction({ type: 'sent', blockHeight: undefined }),
        });

        expect(display).toMatchObject({ kind: 'sent', icon: 'arrowUp', isPending: true });
    });
});
