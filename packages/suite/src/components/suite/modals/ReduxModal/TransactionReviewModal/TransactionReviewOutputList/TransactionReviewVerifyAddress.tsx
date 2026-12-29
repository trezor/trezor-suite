import { Translation } from '@suite/intl';
import { injectGetNamedAddressSupport } from '@suite-common/networks';
import { Card, Column, H3, H4, StepList, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { TransactionReviewOutputTimer } from './TransactionReviewOutputTimer';
import { useTransactionReviewContext } from '../TransactionReviewContext/useTransactionReviewContext';

/** The first step of a payment: a prompt to compare the recipient address with the device. */
export const TransactionReviewVerifyAddress = () => {
    const { account, precomposedForm, deadline, isSending, onTryAgain } =
        useTransactionReviewContext();
    const { getNamedAddressSupport } = useServices(injectGetNamedAddressSupport);

    // If the user typed an ENS name, the form keeps the original input on `address` and the
    // resolved hex on `resolvedAddress`. Both are shown so the user can cross-check what they
    // entered against what the device shows.
    const { address, resolvedAddress } = precomposedForm.outputs?.[0] ?? {};
    const isNameResolved =
        !!address &&
        !!resolvedAddress &&
        address !== resolvedAddress &&
        getNamedAddressSupport(account.symbol).isNameLike(address);

    return (
        <Card>
            <Column gap={32}>
                <Column gap={16}>
                    <H3>
                        <Translation id="TR_SEND_ADDRESS_CONFIRMATION_HEADING" />
                    </H3>
                    {isNameResolved && (
                        <Column gap={2}>
                            <Text typographyStyle="body-sm" color="contentSecondary">
                                <Translation
                                    id="TR_SEND_ADDRESS_CONFIRMATION_ENS_NOTE"
                                    values={{ ensName: address }}
                                />
                            </Text>
                            <Text typographyStyle="body-sm" color="contentSecondary">
                                <Translation
                                    id="TR_SEND_ADDRESS_CONFIRMATION_ENS_WALLET_ADDRESS"
                                    values={{ address: resolvedAddress }}
                                />
                            </Text>
                        </Column>
                    )}
                    {account.networkType === 'solana' && !!deadline && (
                        <TransactionReviewOutputTimer
                            deadline={deadline}
                            onTryAgain={onTryAgain}
                            isSending={isSending}
                        />
                    )}
                </Column>
                <StepList isOrdered bulletGap={16} titleGap={0} gap={32}>
                    <StepList.Item
                        title={
                            <H4 typographyStyle="body-sm">
                                <Translation id="TR_SEND_ADDRESS_CONFIRMATION_ITEM_1_HEADING" />
                            </H4>
                        }
                    />
                    <StepList.Item
                        title={
                            <H4 typographyStyle="body-sm">
                                <Translation id="TR_SEND_ADDRESS_CONFIRMATION_ITEM_2_HEADING" />
                            </H4>
                        }
                    />
                    <StepList.Item
                        state="done"
                        title={
                            <H4 typographyStyle="body-sm">
                                <Translation id="TR_SEND_ADDRESS_CONFIRMATION_ITEM_3_HEADING" />
                            </H4>
                        }
                    />
                </StepList>
            </Column>
        </Card>
    );
};
