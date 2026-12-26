import { Translation, type TranslationKey } from '@suite/intl';
import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { getIsClearSignedEvmClaimFlow, getIsUpdatedSendFlow } from '@suite-common/wallet-utils';
import { Text } from '@trezor/components';
import { isEvmApprovalTxByTextSignature } from '@trezor/network-ethereum-suite-common';

import { TransactionReviewOutputAddress } from './TransactionReviewOutputAddress';
import { TransactionReviewOutputCard } from './TransactionReviewOutputCard';
import { isYieldAction } from './outputTranslations';
import { useTransactionReviewFlowCopy } from './useTransactionReviewFlowCopy';
import { TransactionReviewAddress } from '../../TransactionReviewCard/TransactionReviewAddress';
import { TransactionReviewData } from '../../TransactionReviewCard/TransactionReviewData';
import { TransactionReviewLine } from '../../TransactionReviewCard/TransactionReviewLine';
import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from '../../TransactionReviewContext/useTransactionReviewContext';

const YIELD_VAULT_TITLES: Partial<Record<string, TranslationKey>> = {
    deposit: 'TR_EARN_YIELD_DEPOSIT_TO',
    withdraw: 'TR_EARN_YIELD_WITHDRAW_FROM',
    redeem: 'TR_EARN_YIELD_REDEEM_FROM',
};

type TransactionReviewRecipientOutputProps = {
    type: 'address' | 'regular_legacy' | 'data';
    value: string;
    state: TransactionReviewRowState;
};

/**
 * Where the transaction goes: its recipient address or the calldata of its contract call. A flow
 * Suite composed itself (staking, a vault, an approval, a claim) says what it does in their place.
 */
export const TransactionReviewRecipientOutput = ({
    type,
    value,
    state,
}: TransactionReviewRecipientOutputProps) => {
    const { account, device } = useTransactionReviewContext();
    const { stakeType, evmTxType } = useTransactionReviewFlow();
    const copy = useTransactionReviewFlowCopy();

    const isClearSignedClaim =
        evmTxType === 'claim' && getIsClearSignedEvmClaimFlow(device, account.networkType);
    const isRawClaimData = evmTxType === 'claim' && !stakeType && !isClearSignedClaim;

    const getTitle = (): TranslationKey => {
        if (type === 'data') {
            return isRawClaimData ? 'DATA' : (copy?.label ?? 'DATA');
        }

        return YIELD_VAULT_TITLES[evmTxType ?? ''] ?? copy?.label ?? 'TR_RECIPIENT_ADDRESS';
    };

    const getContent = (): 'flowSentence' | 'name' | 'raw' => {
        if (isYieldAction(evmTxType) && type === 'data' && copy) {
            return 'flowSentence';
        }
        // The value is the name of the vault or of the provider, not an address or calldata.
        if (
            (isYieldAction(evmTxType) && type === 'address') ||
            (isClearSignedClaim && type === 'data')
        ) {
            return 'name';
        }

        return copy && (isEvmApprovalTxByTextSignature(evmTxType) || stakeType)
            ? 'flowSentence'
            : 'raw';
    };

    const content = getContent();
    // Firmware before the updated send flow shows the address on its first screen.
    const isShownOnFirstScreen = type === 'regular_legacy' && !getIsUpdatedSendFlow(device);

    return (
        <TransactionReviewOutputCard title={getTitle()} state={state}>
            <TransactionReviewLine id={content === 'flowSentence' ? 'data' : type}>
                {content === 'flowSentence' && copy && (
                    <Text>
                        <Translation
                            id={copy.value}
                            values={{ symbol: getNetworkDisplaySymbol(account.symbol) }}
                        />
                    </Text>
                )}
                {content === 'name' && <Text>{value}</Text>}
                {content === 'raw' && type === 'data' && <TransactionReviewData value={value} />}
                {content === 'raw' && isShownOnFirstScreen && (
                    <TransactionReviewAddress value={value} isTrusted />
                )}
                {content === 'raw' && type !== 'data' && !isShownOnFirstScreen && (
                    <TransactionReviewOutputAddress value={value} />
                )}
            </TransactionReviewLine>
        </TransactionReviewOutputCard>
    );
};
