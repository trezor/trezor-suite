import { Translation, type TranslationKey } from '@suite/intl';
import { isApprovalFlowSupported, selectSelectedDevice } from '@suite-common/device';
import { type NetworkType } from '@suite-common/wallet-config';
import { BTC_LOCKTIME_VALUE } from '@suite-common/wallet-constants';
import { type StakeType } from '@suite-common/wallet-types';
import {
    type EvmTransactionPurpose,
    isEvmApprovalTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import {
    getIsClearSignedClaim,
    getTranslationValues,
    isWrappedNativeAction,
    isYieldAction,
} from './outputTranslations';
import { type TransactionReviewLinesOutputType } from './transactionReviewLinesOutput';

const getFeeLabel = (networkType: NetworkType) => {
    switch (networkType) {
        case 'ethereum':
            return 'MAX_FEE';
        case 'stellar':
            return 'MAX_FEE';
        case 'solana':
            return 'EXPECTED_FEE';
        default:
            return 'FEE';
    }
};

const getContractTitle = (
    networkType: NetworkType,
    isApprovalFlowSupported: boolean,
    evmTxType?: EvmTransactionPurpose,
): TranslationKey => {
    const isEvmApproval = isEvmApprovalTxByTextSignature(evmTxType);

    if (isEvmApproval && isApprovalFlowSupported) {
        return evmTxType === 'approve' ? 'TR_CONTRACT_APPROVE_TITLE' : 'TR_CONTRACT_REVOKE_TITLE';
    }

    return networkType === 'solana' ? 'TR_TOKEN' : 'TR_CONTRACT_ADDRESS';
};

type TransactionReviewOutputTitleProps = {
    type: TransactionReviewLinesOutputType;
    networkType: NetworkType;
    value: string;
    isRbf: boolean;
    stakeType?: StakeType;
    evmTxType?: EvmTransactionPurpose;
    isTronStakeFreeze?: boolean;
};

export const TransactionReviewOutputTitle = ({
    type,
    networkType,
    value,
    isRbf,
    stakeType,
    evmTxType,
    isTronStakeFreeze,
}: TransactionReviewOutputTitleProps) => {
    const device = useSelector(selectSelectedDevice);

    const translation = getTranslationValues({
        networkType,
        stakeType,
        evmTxType,
        device,
        isTronStakeFreeze,
    });

    switch (type) {
        case 'locktime': {
            const label = new BigNumber(value).gte(BTC_LOCKTIME_VALUE)
                ? 'LOCKTIME_TIMESTAMP'
                : 'LOCKTIME_BLOCKHEIGHT';

            return <Translation id={label} />;
        }
        case 'fee':
            return <Translation id={getFeeLabel(networkType)} />;
        case 'fee-replace':
            return <Translation id="TR_TX_FEE" />;
        case 'reduce-output':
            return <Translation id="AMOUNT" />;
        case 'contract':
            return (
                <Translation
                    id={getContractTitle(networkType, isApprovalFlowSupported(device), evmTxType)}
                />
            );
        case 'address':
        case 'regular_legacy':
            if (evmTxType === 'deposit') {
                return <Translation id="TR_EARN_YIELD_DEPOSIT_TO" />;
            }
            if (evmTxType === 'withdraw') {
                return <Translation id="TR_EARN_YIELD_WITHDRAW_FROM" />;
            }
            if (evmTxType === 'redeem') {
                return <Translation id="TR_EARN_YIELD_REDEEM_FROM" />;
            }

            return <Translation id={translation ? translation.label : 'TR_RECIPIENT_ADDRESS'} />;

        case 'amount':
            if (isYieldAction(evmTxType) || isWrappedNativeAction(evmTxType)) {
                return <Translation id="AMOUNT" />;
            }

            return <Translation id={translation ? translation.label : 'TR_AMOUNT_SENT'} />;
        case 'destination-tag':
            return <Translation id="DESTINATION_TAG" />;
        case 'signing-with':
            return <Translation id="TR_SIGNING_WITH" />;
        case 'network':
            return <Translation id="TR_NETWORK_TITLE" />;
        case 'gas':
            return <Translation id="TR_GAS_PRICE" />;
        case 'txid':
            return <Translation id={isRbf ? 'TR_TXID_RBF' : 'TR_TXID'} />;
        case 'note':
            return <Translation id="TR_TRON_NOTE" />;
        case 'data':
            if (
                evmTxType === 'claim' &&
                !stakeType &&
                !getIsClearSignedClaim(networkType, device)
            ) {
                return <Translation id="DATA" />;
            }

            return <Translation id={translation ? translation.label : 'DATA'} />;
        case 'opreturn':
            return <Translation id="OP_RETURN" />;
        case 'timebounds':
            return <Translation id="TIME_BOUNDS" />;
        case 'approve_data':
            return (
                <Translation
                    id={evmTxType === 'approve' ? 'TR_APPROVE_DATA_TITLE' : 'TR_REVOKE_DATA_TITLE'}
                />
            );
        case 'recipient_name':
            return <Translation id="TR_TRADING_PROVIDER" />;
        case 'swap_intent':
        case 'contract_intent':
            return <Translation id="TR_TRADING_INTENT" />;
        case 'fee-limit':
            return <Translation id="TR_SUMMARY" />;
        case 'rewards':
            return <Translation id="TR_REWARD_TOKENS" />;
        case 'tron-vote':
            return <Translation id="TR_SUMMARY" />;
        case 'tron-withdraw':
        case 'tron-claim':
            return <Translation id="TR_STAKE_CLAIM" />;
        default:
            return exhaustive(type);
    }
};
