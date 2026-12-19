import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { isApprovalFlowSupported } from '@suite-common/device';
import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { BTC_LOCKTIME_VALUE } from '@suite-common/wallet-constants';
import { type TransactionReviewOutput as TransactionReviewOutputType } from '@suite-common/wallet-types';
import { Text } from '@trezor/components';
import {
    getWrappedNativeSymbol,
    isEvmApprovalTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewAmountOutput } from './TransactionReviewAmountOutput';
import { TransactionReviewApprovalOutput } from './TransactionReviewApprovalOutput';
import { TransactionReviewDataOutput } from './TransactionReviewDataOutput';
import { TransactionReviewOutputAddress } from './TransactionReviewOutputAddress';
import { TransactionReviewOutputCard } from './TransactionReviewOutputCard';
import { TransactionReviewRecipientOutput } from './TransactionReviewRecipientOutput';
import { isWrappedNativeAction, wrappedNativeIntentStrings } from './outputTranslations';
import { TransactionReviewAddress } from '../../TransactionReviewCard/TransactionReviewAddress';
import { TransactionReviewAmount } from '../../TransactionReviewCard/TransactionReviewAmount';
import { TransactionReviewLine } from '../../TransactionReviewCard/TransactionReviewLine';
import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from '../../TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewOutputAssets } from '../TransactionReviewOutputAssets';

// Rows that show the output's value as the device does.
const DEVICE_TEXT_TITLES = {
    opreturn: 'OP_RETURN',
    'signing-with': 'TR_SIGNING_WITH',
    recipient_name: 'TR_TRADING_PROVIDER',
} satisfies Record<string, TranslationKey>;

// Rows whose text does not depend on the transaction: the device shows the same for each.
const FIXED_TEXTS = {
    timebounds: { title: 'TIME_BOUNDS', text: 'TIME_BOUNDS_IS_NOT_SET' },
    network: { title: 'TR_NETWORK_TITLE', text: 'TR_NETWORK_TESTNET' },
    swap_intent: { title: 'TR_TRADING_INTENT', text: 'TR_TRADING_INTENT_SWAP' },
    'tron-withdraw': { title: 'TR_STAKE_CLAIM', text: 'TR_EARN_TRON_CLAIM_WITHDRAW' },
    'tron-claim': { title: 'TR_STAKE_CLAIM', text: 'TR_EARN_TRON_CLAIM_CONFIRM' },
} satisfies Record<string, Record<'title' | 'text', TranslationKey>>;

export type TransactionReviewOutputProps = {
    output: TransactionReviewOutputType;
    state: TransactionReviewRowState;
};

/** One screen of the device as a card: each kind of row composes its own lines. */
export const TransactionReviewOutput = ({ output, state }: TransactionReviewOutputProps) => {
    const { account, device } = useTransactionReviewContext();
    const { stakeType, evmTxType, isRbfAction, nativeToken } = useTransactionReviewFlow();
    const { translationString } = useTranslation();
    const locale = useSelector(selectLanguage);
    const { networkType, symbol } = account;

    switch (output.type) {
        case 'address':
        case 'regular_legacy':
            // The staking row already names what a bumped stake does.
            if (isRbfAction && stakeType) return null;

            return (
                <TransactionReviewRecipientOutput
                    type={output.type}
                    value={output.value}
                    state={state}
                />
            );
        case 'data':
            return (
                <TransactionReviewRecipientOutput type="data" value={output.value} state={state} />
            );
        case 'amount':
            return (
                <TransactionReviewAmountOutput
                    value={output.value}
                    value2={output.value2}
                    token={output.token}
                    state={state}
                />
            );
        case 'approve_data':
            return (
                <TransactionReviewApprovalOutput
                    value={output.value}
                    value2={output.value2}
                    token={output.token}
                    state={state}
                />
            );
        case 'traded_assets':
            return (
                <TransactionReviewOutputAssets
                    title={
                        <Translation id={output.receiveAddress ? 'TR_CONTRACT' : 'TR_MY_ASSETS'} />
                    }
                    state={state}
                    send={output.send}
                    receive={output.receive}
                    receiveAddress={output.receiveAddress}
                />
            );
        case 'gas':
        case 'fee': {
            const feeTitle = networkType === 'solana' ? 'EXPECTED_FEE' : 'FEE';
            const maxFeeTitle =
                networkType === 'ethereum' || networkType === 'stellar' ? 'MAX_FEE' : feeTitle;

            return (
                <TransactionReviewOutputCard
                    title={output.type === 'gas' ? 'TR_GAS_PRICE' : maxFeeTitle}
                    state={state}
                    hasFiat
                >
                    <TransactionReviewLine id={output.type} label={<Translation id="AMOUNT" />}>
                        <TransactionReviewAmount value={output.value} token={nativeToken} />
                    </TransactionReviewLine>
                </TransactionReviewOutputCard>
            );
        }
        case 'fee-replace':
            return (
                <TransactionReviewOutputCard title="TR_TX_FEE" state={state} hasFiat>
                    <TransactionReviewLine
                        id="increase-fee-by"
                        label={<Translation id="TR_INCREASE_FEE_BY" />}
                    >
                        <TransactionReviewAmount value={output.value} />
                    </TransactionReviewLine>
                    <TransactionReviewLine
                        id="increased-fee"
                        label={<Translation id="TR_INCREASED_FEE" />}
                    >
                        <TransactionReviewAmount value={output.value2} />
                    </TransactionReviewLine>
                </TransactionReviewOutputCard>
            );
        case 'reduce-output':
            return (
                <TransactionReviewOutputCard title="AMOUNT" state={state} hasFiat>
                    <TransactionReviewLine
                        id="decrease-address"
                        label={<Translation id="TR_RECIPIENT_ADDRESS" />}
                    >
                        <TransactionReviewOutputAddress value={output.label} />
                    </TransactionReviewLine>
                    <TransactionReviewLine
                        id="decrease-by"
                        label={<Translation id="TR_DECREASE_AMOUNT_BY" />}
                    >
                        <TransactionReviewAmount value={output.value} />
                    </TransactionReviewLine>
                    <TransactionReviewLine
                        id="decreased-amount"
                        label={<Translation id="TR_DECREASED_AMOUNT" />}
                    >
                        <TransactionReviewAmount value={output.value2} />
                    </TransactionReviewLine>
                </TransactionReviewOutputCard>
            );
        case 'note':
            return (
                <TransactionReviewOutputCard title="TR_TRON_NOTE" state={state}>
                    <TransactionReviewLine id="note">
                        <Text>{output.value}</Text>
                    </TransactionReviewLine>
                </TransactionReviewOutputCard>
            );
        case 'fee-limit':
            return (
                <TransactionReviewOutputCard title="TR_SUMMARY" state={state}>
                    <TransactionReviewLine id="fee-limit" label={<Translation id="TR_FEE_LIMIT" />}>
                        <Text>{`${localizeNumber(output.value, locale)} SUN`}</Text>
                    </TransactionReviewLine>
                </TransactionReviewOutputCard>
            );
        case 'rewards':
            return (
                <TransactionReviewOutputCard title="TR_REWARD_TOKENS" state={state}>
                    {output.rewards.map(({ tokenAddress, tokenSymbol }) => (
                        <TransactionReviewLine id={`reward-${tokenAddress}`} key={tokenAddress}>
                            <Text>{tokenSymbol || tokenAddress}</Text>
                        </TransactionReviewLine>
                    ))}
                </TransactionReviewOutputCard>
            );
        case 'tron-vote':
            return (
                <TransactionReviewOutputCard title="TR_SUMMARY" state={state}>
                    <TransactionReviewLine id="address" label={<Translation id="TR_ADDRESS" />}>
                        <TransactionReviewAddress
                            value={output.value}
                            isTrusted
                            isChunked={false}
                        />
                    </TransactionReviewLine>
                    <TransactionReviewLine id="votes" label={<Translation id="TR_TRON_VOTES" />}>
                        <Text>{output.value2 ?? ''}</Text>
                    </TransactionReviewLine>
                </TransactionReviewOutputCard>
            );
        case 'txid':
            return (
                <TransactionReviewDataOutput
                    id="txid"
                    title={isRbfAction ? 'TR_TXID_RBF' : 'TR_TXID'}
                    value={output.value}
                    state={state}
                />
            );
        case 'contract': {
            const approvalTitle =
                evmTxType === 'approve' ? 'TR_CONTRACT_APPROVE_TITLE' : 'TR_CONTRACT_REVOKE_TITLE';
            const contractTitle = networkType === 'solana' ? 'TR_TOKEN' : 'TR_CONTRACT_ADDRESS';

            return (
                <TransactionReviewDataOutput
                    id="contract"
                    title={
                        isEvmApprovalTxByTextSignature(evmTxType) && isApprovalFlowSupported(device)
                            ? approvalTitle
                            : contractTitle
                    }
                    value={output.value}
                    state={state}
                />
            );
        }
        case 'locktime':
            return (
                <TransactionReviewDataOutput
                    id="locktime"
                    title={
                        new BigNumber(output.value).gte(BTC_LOCKTIME_VALUE)
                            ? 'LOCKTIME_TIMESTAMP'
                            : 'LOCKTIME_BLOCKHEIGHT'
                    }
                    value={output.value}
                    state={state}
                />
            );
        case 'opreturn':
        case 'signing-with':
        case 'recipient_name':
            return (
                <TransactionReviewDataOutput
                    id={output.type}
                    title={DEVICE_TEXT_TITLES[output.type]}
                    value={output.value}
                    state={state}
                />
            );
        case 'timebounds':
        case 'network':
        case 'swap_intent':
        case 'tron-withdraw':
        case 'tron-claim':
            return (
                <TransactionReviewDataOutput
                    id={output.type}
                    title={FIXED_TEXTS[output.type].title}
                    value={translationString(FIXED_TEXTS[output.type].text)}
                    state={state}
                />
            );
        case 'destination-tag':
            return (
                <TransactionReviewDataOutput
                    id="destination-tag"
                    title="DESTINATION_TAG"
                    value={output.value || translationString('DESTINATION_TAG_NOT_SET')}
                    state={state}
                />
            );
        case 'contract_intent':
            return (
                <TransactionReviewDataOutput
                    id="contract_intent"
                    title="TR_TRADING_INTENT"
                    value={
                        isWrappedNativeAction(evmTxType)
                            ? translationString(wrappedNativeIntentStrings[evmTxType], {
                                  nativeSymbol: getNetworkDisplaySymbol(symbol),
                                  tokenSymbol: getWrappedNativeSymbol(symbol),
                              })
                            : ''
                    }
                    state={state}
                />
            );
        default:
            return exhaustive(output);
    }
};
