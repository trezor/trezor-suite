import { type ExchangeTrade } from 'invity-api';

import {
    type SendState,
    type YieldRootState,
    getYieldSessionKey,
    initialStablecoinYieldState,
    initialStablecoinYieldTxReviewState,
    initialTronStakeTxReview,
    stakeInitialState,
} from '@suite-common/wallet-core';
import { mockYieldSessionState } from '@suite-common/wallet-core/mocks';
import {
    type AllowanceTransactionType,
    type FormState,
    type StakeFormState,
} from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type StakingTxReviewState } from './stakingTransactionReview';
import { getTransactionReview, getTransactionReviewDeadline, selectTxType } from './utils';

const SELECTED_QUOTE_TIMESTAMP = new Date('2026-10-23T10:00:00Z').getTime();
const CREATED_TX_TIMESTAMP = SELECTED_QUOTE_TIMESTAMP + 20_000;

const providerBuiltQuote: ExchangeTrade = {
    isDex: true,
    dexTx: { from: 'from', to: 'to', data: 'AQAAAAAA', value: '0' },
};

describe('getTransactionReviewDeadline', () => {
    it('continues the offer review countdown for an exchange of a provider-built solana transaction', () => {
        expect(
            getTransactionReviewDeadline({
                networkType: 'solana',
                createdTxTimestamp: CREATED_TX_TIMESTAMP,
                isExchange: true,
                selectedQuote: providerBuiltQuote,
                selectedQuoteTimestamp: SELECTED_QUOTE_TIMESTAMP,
            }),
        ).toEqual({ deadline: SELECTED_QUOTE_TIMESTAMP + 30_000, shouldCheckTxTimeValidity: true });
    });

    it('keeps the signing budget for a solana exchange without a provider-built transaction', () => {
        expect(
            getTransactionReviewDeadline({
                networkType: 'solana',
                createdTxTimestamp: CREATED_TX_TIMESTAMP,
                isExchange: true,
                selectedQuote: {
                    isDex: true,
                    dexTx: { from: 'from', to: 'to', data: '', value: '1' },
                },
                selectedQuoteTimestamp: SELECTED_QUOTE_TIMESTAMP,
            }),
        ).toEqual({ deadline: CREATED_TX_TIMESTAMP + 24_000, shouldCheckTxTimeValidity: true });
    });

    it('ignores a leftover exchange quote when the review is not an exchange', () => {
        expect(
            getTransactionReviewDeadline({
                networkType: 'solana',
                createdTxTimestamp: CREATED_TX_TIMESTAMP,
                isExchange: false,
                selectedQuote: providerBuiltQuote,
                selectedQuoteTimestamp: SELECTED_QUOTE_TIMESTAMP,
            }),
        ).toEqual({ deadline: CREATED_TX_TIMESTAMP + 24_000, shouldCheckTxTimeValidity: true });
    });

    it('does not check the validity without a composed solana transaction', () => {
        expect(
            getTransactionReviewDeadline({
                networkType: 'solana',
                createdTxTimestamp: 0,
                isExchange: false,
                selectedQuote: undefined,
                selectedQuoteTimestamp: undefined,
            }).shouldCheckTxTimeValidity,
        ).toBe(false);
    });

    it('does not check the validity outside solana', () => {
        expect(
            getTransactionReviewDeadline({
                networkType: 'ethereum',
                createdTxTimestamp: CREATED_TX_TIMESTAMP,
                isExchange: true,
                selectedQuote: providerBuiltQuote,
                selectedQuoteTimestamp: SELECTED_QUOTE_TIMESTAMP,
            }).shouldCheckTxTimeValidity,
        ).toBe(false);
    });
});

describe('selectTxType', () => {
    const precomposedForm: FormState = {
        outputs: [],
        feePerUnit: '20',
        feeLimit: '21000',
        options: ['broadcast'],
        isCoinControlEnabled: false,
        hasCoinControlBeenOpened: false,
        selectedUtxos: [],
    };
    const precomposedTx: PrecomposedTransactionFinal = {
        type: 'final',
        fee: '420000',
        feePerByte: '20',
        feeLimit: '21000',
        totalSpent: '420000',
        bytes: 0,
        inputs: [],
        outputs: [],
        outputsPermutation: [],
    };

    const createState = (isYieldInReview: boolean): YieldRootState => ({
        wallet: {
            stablecoinYield: {
                ...initialStablecoinYieldState,
                txReview: isYieldInReview
                    ? { ...initialStablecoinYieldTxReviewState, precomposedTx }
                    : initialStablecoinYieldTxReviewState,
            },
        },
    });

    it('names a staking review from the staking, the stake and the Tron stake sources', () => {
        expect(selectTxType(createState(false), 'staking', precomposedForm)).toBe('stake');
        expect(selectTxType(createState(false), 'stake', precomposedForm)).toBe('stake');
        expect(selectTxType(createState(false), 'tronStake', precomposedForm)).toBe('stake');
    });

    it('names a yield review from the yield state', () => {
        expect(selectTxType(createState(true), 'yield', precomposedForm)).toBe('yield');
    });

    it.each<AllowanceTransactionType>(['approve', 'revoke'])(
        'names a vault %s reviewed through the send form as yield',
        txType => {
            const state: YieldRootState = {
                wallet: {
                    stablecoinYield: {
                        ...initialStablecoinYieldState,
                        deposit: {
                            [getYieldSessionKey('deposit')]: mockYieldSessionState({
                                approval: {
                                    modalState: {
                                        amount: '100',
                                        contractAddress: '0xtoken',
                                        spender: '0xvault',
                                        txType,
                                    },
                                },
                            }),
                        },
                    },
                },
            };

            expect(selectTxType(state, 'send', precomposedForm)).toBe('yield');
        },
    );

    it('names a trade from the form and leaves a plain send unnamed', () => {
        expect(
            selectTxType(createState(false), 'send', {
                ...precomposedForm,
                trading: { activeSection: 'exchange', isSlip24Active: false },
            }),
        ).toBe('trade');
        expect(selectTxType(createState(false), 'send', precomposedForm)).toBeUndefined();
    });
});

describe('getTransactionReview', () => {
    const precomposedTx: PrecomposedTransactionFinal = {
        type: 'final',
        fee: '420000',
        feePerByte: '20',
        feeLimit: '21000',
        totalSpent: '420000',
        bytes: 0,
        inputs: [],
        outputs: [],
        outputsPermutation: [],
    };
    const stakeForm: StakeFormState = {
        stakeType: 'stake',
        outputs: [],
        feePerUnit: '',
        feeLimit: '',
        options: ['broadcast'],
        isCoinControlEnabled: false,
        hasCoinControlBeenOpened: false,
        selectedUtxos: [],
    };

    const idleSend: SendState = { drafts: {} };
    const tronStakeTxReview = { ...initialTronStakeTxReview, precomposedTx };
    const yieldTxReview = { ...initialStablecoinYieldTxReviewState, precomposedTx };
    const send: SendState = { ...idleSend, precomposedTx };
    const stakingTxReview: StakingTxReviewState = {
        precomposedTx,
        precomposedForm: stakeForm,
        accountKey: mockAccountKey({ symbol: asNetworkSymbol('eth') }),
    };
    const stake = { ...stakeInitialState, precomposedTx, precomposedForm: stakeForm };

    const idle = {
        tronStakeTxReview: initialTronStakeTxReview,
        yieldTxReview: initialStablecoinYieldTxReviewState,
        send: idleSend,
        stakingTxReview: null,
        stake: stakeInitialState,
    };

    it('reviews the Tron stake transaction before any other', () => {
        expect(
            getTransactionReview({
                tronStakeTxReview,
                yieldTxReview,
                send,
                stakingTxReview,
                stake,
            }),
        ).toEqual({ source: 'tronStake', txInfoState: tronStakeTxReview });
    });

    it('reviews the yield transaction before a send, a staking step and the stake form', () => {
        expect(
            getTransactionReview({ ...idle, yieldTxReview, send, stakingTxReview, stake }),
        ).toEqual({ source: 'yield', txInfoState: yieldTxReview });
    });

    it('reviews the send transaction before a staking step and the stake form', () => {
        expect(getTransactionReview({ ...idle, send, stakingTxReview, stake })).toEqual({
            source: 'send',
            txInfoState: send,
        });
    });

    it('reviews the staking step under review before the stake form', () => {
        expect(getTransactionReview({ ...idle, stakingTxReview, stake })).toEqual({
            source: 'staking',
            txInfoState: stakingTxReview,
        });
    });

    it('falls back to the stake form, also when nothing is composed for a review', () => {
        expect(getTransactionReview({ ...idle, stake })).toEqual({
            source: 'stake',
            txInfoState: stake,
        });
        expect(getTransactionReview(idle)).toEqual({
            source: 'stake',
            txInfoState: stakeInitialState,
        });
    });
});
