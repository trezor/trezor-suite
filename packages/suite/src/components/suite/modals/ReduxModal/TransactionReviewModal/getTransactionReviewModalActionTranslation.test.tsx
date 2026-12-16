import { AssetSymbol } from '@suite/assets';
import { toTokenAddress } from '@suite-common/tokens';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getTransactionReviewModalActionTranslation } from './getTransactionReviewModalActionTranslation';

const TOKEN_CONTRACT = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';

const usdc: TokenInfo = {
    standard: 'ERC20',
    contract: TOKEN_CONTRACT,
    symbol: 'USDC',
    decimals: 6,
};

type GetTranslationParams = Partial<
    Parameters<typeof getTransactionReviewModalActionTranslation>[0]
> & {
    source: 'heading' | 'button';
};

const getTranslation = (params: GetTranslationParams) =>
    getTransactionReviewModalActionTranslation({
        symbol: asNetworkSymbol('eth'),
        stakeType: null,
        evmTxType: undefined,
        tradingSection: undefined,
        tronStakingKind: undefined,
        approvalToken: undefined,
        isBumpFeeRbfAction: false,
        isCancelRbfAction: false,
        ...params,
    });

const approvalHeading = (id: string) => ({
    id,
    values: {
        displaySymbol: (
            <AssetSymbol
                networkSymbol={asNetworkSymbol('eth')}
                contractAddress={toTokenAddress(TOKEN_CONTRACT)}
            />
        ),
    },
});

describe('getTransactionReviewModalActionTranslation', () => {
    it('describes an approval signed outside of any trading or earn form state', () => {
        const approval = { evmTxType: 'approve', approvalToken: usdc } as const;

        expect(getTranslation({ ...approval, source: 'heading' })).toEqual(
            approvalHeading('TR_APPROVAL_APPROVE_TOKEN_SPENDING'),
        );
        expect(getTranslation({ ...approval, source: 'button' })).toEqual({
            id: 'TR_APPROVE_DATA_TITLE',
        });
    });

    it('describes a revocation', () => {
        const revocation = { evmTxType: 'revoke', approvalToken: usdc } as const;

        expect(getTranslation({ ...revocation, source: 'heading' })).toEqual(
            approvalHeading('TR_APPROVAL_REVOKE_TOKEN_SPENDING'),
        );
        expect(getTranslation({ ...revocation, source: 'button' })).toEqual({
            id: 'TR_REVOKE_DATA_TITLE',
        });
    });

    it('falls back to the symbol-less title when the approved token is unknown', () => {
        expect(getTranslation({ evmTxType: 'approve', source: 'heading' })).toEqual({
            id: 'TR_APPROVE_DATA_TITLE',
        });
    });

    it('keeps describing a fee bump of a pending approval as a replacement', () => {
        expect(
            getTranslation({
                evmTxType: 'approve',
                approvalToken: usdc,
                source: 'heading',
                isBumpFeeRbfAction: true,
            }),
        ).toEqual({ id: 'TR_REPLACE_TX' });
    });

    it('keeps describing an exchange transaction without approval calldata as a swap', () => {
        expect(getTranslation({ tradingSection: 'exchange', source: 'heading' })).toEqual({
            id: 'TR_TRADING_SWAP',
        });
    });

    it.each([
        ['deposit', 'TR_EARN_YIELD_DEPOSIT', 'TR_EARN_YIELD_DEPOSIT_BUTTON'],
        ['withdraw', 'TR_EARN_YIELD_WITHDRAW_TITLE', 'TR_EARN_YIELD_WITHDRAW'],
        ['claim', 'TR_EARN_YIELD_CLAIM_REWARDS', 'TR_EARN_YIELD_CLAIM'],
    ] as const)(
        'labels the heading and the send button of a yield %s separately',
        (evmTxType, heading, button) => {
            expect(getTranslation({ evmTxType, source: 'heading' })).toEqual({ id: heading });
            expect(getTranslation({ evmTxType, source: 'button' })).toEqual({ id: button });
        },
    );
});
