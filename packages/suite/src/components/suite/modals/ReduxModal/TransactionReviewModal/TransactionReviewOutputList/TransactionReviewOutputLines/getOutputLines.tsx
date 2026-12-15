import { Translation, type TranslationFunction } from '@suite/intl';
import { type Locale } from '@suite-common/locale';
import { type TrezorDevice } from '@suite-common/suite-types';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import {
    type Account,
    type StakeType,
    type TransactionReviewOutput,
    type YieldClaimReward,
} from '@suite-common/wallet-types';
import {
    getCardanoFingerprint,
    getIsUpdatedSendFlow,
    isAllowanceUnlimited,
} from '@suite-common/wallet-utils';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import {
    type EvmTransactionPurpose,
    getWrappedNativeSymbol,
    isEvmApprovalTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';
import { exhaustive } from '@trezor/type-utils';
import { localizeNumber } from '@trezor/utils';

import {
    getIsClearSignedClaim,
    getTranslationValues,
    isWrappedNativeAction,
    isYieldAction,
    wrappedNativeIntentStrings,
    yieldStrings,
} from './outputTranslations';
import { type TransactionReviewLinesOutputType } from './transactionReviewLinesOutput';
import { type OutputElementLine } from '../TransactionReviewOutputElement';

const getLegacyAddressLineType = (device?: TrezorDevice): OutputElementLine['type'] =>
    device && !getIsUpdatedSendFlow(device) ? 'safe-address' : 'address';

type GetOutputLinesParams = {
    type: TransactionReviewLinesOutputType;
    account: Account;
    value: string;
    value2?: string;
    label?: string;
    stakeType?: StakeType;
    evmTxType?: EvmTransactionPurpose;
    device?: TrezorDevice;
    token?: TransactionReviewOutput['token'];
    nativeToken?: TokenInfo;
    rewards?: YieldClaimReward[];
    translationString: TranslationFunction;
    locale: Locale;
};

export const getOutputLines = ({
    type,
    account,
    value,
    value2 = '',
    label = '',
    stakeType,
    evmTxType,
    device,
    token,
    nativeToken,
    rewards,
    translationString,
    locale,
}: GetOutputLinesParams): OutputElementLine[] => {
    const { networkType, symbol } = account;

    switch (type) {
        case 'gas':
        case 'fee':
            return [
                {
                    id: type,
                    type: 'amount',
                    label: <Translation id="AMOUNT" />,
                    value,
                    token: nativeToken,
                },
            ];
        case 'fee-replace':
            return [
                {
                    id: 'increase-fee-by',
                    type: 'amount',
                    label: <Translation id="TR_INCREASE_FEE_BY" />,
                    value,
                },
                {
                    id: 'increased-fee',
                    type: 'amount',
                    label: <Translation id="TR_INCREASED_FEE" />,
                    value: value2,
                },
            ];
        case 'reduce-output':
            return [
                {
                    id: 'decrease-address',
                    type: 'address',
                    label: <Translation id="TR_RECIPIENT_ADDRESS" />,
                    value: label,
                },
                {
                    id: 'decrease-by',
                    type: 'amount',
                    label: <Translation id="TR_DECREASE_AMOUNT_BY" />,
                    value,
                },
                {
                    id: 'decreased-amount',
                    type: 'amount',
                    label: <Translation id="TR_DECREASED_AMOUNT" />,
                    value: value2,
                },
            ];
        case 'note': {
            return [
                {
                    id: type,
                    type: 'default',
                    value,
                },
            ];
        }
        case 'address':
        case 'data':
        case 'regular_legacy': {
            const translationValues = getTranslationValues({
                networkType,
                stakeType,
                evmTxType,
                device,
            });

            if (isYieldAction(evmTxType)) {
                if (type === 'data' && translationValues) {
                    return [
                        {
                            id: 'data',
                            type: 'default',
                            value: translationString(translationValues.value, {}),
                        },
                    ];
                }

                if (type === 'address') {
                    return [
                        {
                            id: 'address',
                            type: 'default',
                            value,
                        },
                    ];
                }
            }

            if (
                evmTxType === 'claim' &&
                type === 'data' &&
                getIsClearSignedClaim(networkType, device)
            ) {
                return [
                    {
                        id: 'data',
                        type: 'default',
                        value,
                    },
                ];
            }

            const translation = translationValues?.value;

            const defaultOutput = [
                {
                    id: type,
                    type: type === 'regular_legacy' ? getLegacyAddressLineType(device) : type,
                    value,
                },
            ];

            if (!translation) {
                return defaultOutput;
            }

            const isEvmApproval = isEvmApprovalTxByTextSignature(evmTxType);
            if (isEvmApproval) {
                return [
                    {
                        id: 'data',
                        type: 'default',
                        value: translationString(translation, {}),
                    },
                ];
            }
            if (stakeType) {
                return [
                    {
                        id: 'data',
                        type: 'default',
                        value: translationString(translation, {
                            symbol: getNetworkDisplaySymbol(symbol),
                        }),
                    },
                ];
            }

            return defaultOutput;
        }
        case 'txid':
        case 'contract':
        case 'opreturn':
        case 'destination-tag':
        case 'locktime':
        case 'timebounds':
        case 'network':
        case 'recipient_name':
        case 'signing-with':
            return [
                {
                    id: type,
                    type: 'data',
                    value,
                },
            ];
        case 'swap_intent':
            return [
                {
                    id: 'swap_intent',
                    type: 'data',
                    value: translationString('TR_TRADING_INTENT_SWAP', {}),
                },
            ];
        case 'contract_intent':
            return [
                {
                    id: 'contract_intent',
                    type: 'data',
                    value: isWrappedNativeAction(evmTxType)
                        ? translationString(wrappedNativeIntentStrings[evmTxType], {
                              nativeSymbol: getNetworkDisplaySymbol(symbol),
                              tokenSymbol: getWrappedNativeSymbol(symbol),
                          })
                        : '',
                },
            ];
        case 'amount': {
            if (isYieldAction(evmTxType)) {
                return [
                    {
                        id: 'amount',
                        label: <Translation id={yieldStrings[evmTxType].amount} />,
                        value,
                        type: 'amount',
                        token: token || nativeToken,
                    },
                    {
                        id: 'chain',
                        label: <Translation id="TR_CHAIN" />,
                        value: value2,
                        type: 'data',
                    },
                ];
            }

            const output: OutputElementLine[] = [
                {
                    id: type,
                    // The card heading already reads "Amount" for a wrap/unwrap, so labelling
                    // the line too would print it twice.
                    label: isWrappedNativeAction(evmTxType) ? undefined : (
                        <Translation id="AMOUNT" />
                    ),
                    value,
                    type: 'amount',
                    token: token || nativeToken,
                },
            ];
            if (networkType === 'cardano' && token) {
                const fingerprint = getCardanoFingerprint(account?.tokens, token?.symbol);
                if (fingerprint) {
                    output.push({
                        id: 'cardano-fingerprint',
                        label: <Translation id="TR_CARDANO_FINGERPRINT_HEADLINE" />,
                        value: fingerprint,
                        type: 'default',
                    });
                }
                if (token.decimals !== 0) {
                    output.push({
                        id: 'cardano-trezor-amount',
                        label: <Translation id="TR_CARDANO_TREZOR_AMOUNT_HEADLINE" />,
                        value,
                        type: 'default',
                    });
                }
            }

            return output;
        }
        case 'approve_data': {
            const isMaxApproval =
                typeof token?.decimals === 'number' &&
                isAllowanceUnlimited({ amount: value, decimals: token.decimals, isSubunit: true });
            const isApprovalTx = evmTxType === 'approve';
            const type = isMaxApproval || !isApprovalTx ? 'data' : 'amount';
            const getValue = () => {
                if (!isApprovalTx && token?.symbol) {
                    return token.symbol;
                }

                return isMaxApproval ? translationString('TR_APPROVE_AMOUNT_UNLIMITED', {}) : value;
            };

            return [
                {
                    id: 'approve-amount',
                    label: (
                        <Translation
                            id={isApprovalTx ? 'TR_APPROVE_AMOUNT_TITLE' : 'TR_REVOKE_AMOUNT_TITLE'}
                        />
                    ),
                    value: getValue(),
                    token,
                    type,
                },
                {
                    id: 'approve-chain',
                    label: <Translation id="TR_CHAIN" />,
                    value: value2,
                    type: 'data',
                },
            ];
        }
        case 'fee-limit':
            return [
                {
                    id: 'fee-limit',
                    label: <Translation id="TR_FEE_LIMIT" />,
                    type: 'default' as const,
                    value: `${localizeNumber(value, locale)} SUN`,
                },
            ];
        case 'rewards':
            return (rewards ?? []).map(reward => ({
                id: `reward-${reward.tokenAddress}`,
                value: reward.tokenSymbol || reward.tokenAddress,
                type: 'default' as const,
            }));
        case 'tron-vote':
            return [
                {
                    id: 'address',
                    type: 'safe-address',
                    label: <Translation id="TR_ADDRESS" />,
                    value,
                    isChunked: false,
                },
                {
                    id: 'votes',
                    type: 'default',
                    label: <Translation id="TR_TRON_VOTES" />,
                    value: value2,
                },
            ];
        case 'tron-withdraw':
            return [
                {
                    id: 'tron-withdraw',
                    type: 'data',
                    value: translationString('TR_EARN_TRON_CLAIM_WITHDRAW'),
                },
            ];
        case 'tron-claim':
            return [
                {
                    id: 'tron-claim',
                    type: 'data',
                    value: translationString('TR_EARN_TRON_CLAIM_CONFIRM'),
                },
            ];
        default:
            return exhaustive(type);
    }
};
