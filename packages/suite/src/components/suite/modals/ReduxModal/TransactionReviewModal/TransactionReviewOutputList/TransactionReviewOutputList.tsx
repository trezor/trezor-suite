import { useEffect, useRef } from 'react';

import styled from 'styled-components';

import { Translation } from '@suite/intl';
import {
    getIsVerifyAddressStep,
    getTransactionReviewRowState,
} from '@suite-common/transaction-review';
import { selectAccounts } from '@suite-common/wallet-core';
import { findAccountsByAddress } from '@suite-common/wallet-utils';
import { Column, H4 } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewOutput } from './TransactionReviewOutput/TransactionReviewOutput';
import { TransactionReviewTotalOutput } from './TransactionReviewTotalOutput';
import { TransactionReviewVerifyAddress } from './TransactionReviewVerifyAddress';
import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
    useTransactionReviewTotal,
} from '../TransactionReviewContext/useTransactionReviewContext';

const Wrapper = styled.div`
    scroll-margin-top: 48px;
`;

/** The rows of the review in the order the device confirms them, ending with its summary. */
export const TransactionReviewOutputList = () => {
    const {
        account,
        precomposedForm,
        serializedTx,
        outputs,
        reviewStep,
        isFirstStep,
        lastButtonRequestCode,
    } = useTransactionReviewContext();
    const flow = useTransactionReviewFlow();
    const total = useTransactionReviewTotal();
    const accounts = useSelector(selectAccounts);
    const outputRefs = useRef<(HTMLDivElement | null)[]>([]);
    const totalOutputRef = useRef<HTMLDivElement | null>(null);
    const hasSignedTx = !!serializedTx;

    useEffect(() => {
        if (reviewStep === outputs.length || hasSignedTx) {
            // When the tx is signed, the outputs are updated, so we use instant scroll to prevent jumping
            totalOutputRef.current?.scrollIntoView({
                behavior: hasSignedTx ? 'instant' : 'smooth',
            });
        } else if (reviewStep !== 0) {
            outputRefs.current[reviewStep]?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [reviewStep, outputs.length, hasSignedTx]);

    const [firstOutput] = outputs;
    const isVerifyAddressStep = getIsVerifyAddressStep({
        ...flow,
        outputs,
        isFirstStep,
        hasSignedTx,
        isRecipientOwnAccount:
            firstOutput?.type === 'address' &&
            findAccountsByAddress(account.symbol, firstOutput.value, accounts).length > 0,
        transactionData: precomposedForm.transactionData,
    });

    if (isVerifyAddressStep) {
        return <TransactionReviewVerifyAddress />;
    }

    const recipients = outputs.filter(({ type }) => type === 'address' || type === 'opreturn');
    const isMultirecipient = recipients.length > 1;
    const summaryIndex = outputs.findIndex(
        ({ type }) => !['address', 'amount', 'opreturn'].includes(type),
    );

    return (
        <Column gap={16}>
            {outputs.map((output, index) => (
                <Wrapper
                    key={index}
                    data-testid={`@modal/transaction-review/output-${index}`}
                    ref={(ref: HTMLDivElement | null) => {
                        outputRefs.current[index] = ref;
                    }}
                >
                    <Column gap={12}>
                        {isMultirecipient && output.type === 'address' && (
                            <H4 margin={{ top: recipients.indexOf(output) === 0 ? 0 : 8 }}>
                                <Translation
                                    id="TR_SEND_RECIPIENT_ADDRESS"
                                    values={{ index: recipients.indexOf(output) + 1 }}
                                />
                            </H4>
                        )}
                        {isMultirecipient &&
                            output.type !== 'address' &&
                            index === summaryIndex && (
                                <H4 margin={{ top: 8 }}>
                                    <Translation id="TR_SUMMARY" />
                                </H4>
                            )}

                        <TransactionReviewOutput
                            output={output}
                            state={getTransactionReviewRowState({
                                index,
                                currentStep: reviewStep,
                                hasSignedTx,
                            })}
                        />
                    </Column>
                </Wrapper>
            ))}

            {!!total && (
                <Wrapper ref={totalOutputRef}>
                    <Column gap={12}>
                        {isMultirecipient && summaryIndex === -1 && (
                            <H4 margin={{ top: 8 }}>
                                <Translation id="TR_SUMMARY" />
                            </H4>
                        )}
                        <TransactionReviewTotalOutput
                            total={total}
                            state={getTransactionReviewRowState({
                                index: outputs.length,
                                currentStep: reviewStep,
                                hasSignedTx,
                                lastButtonRequestCode,
                            })}
                        />
                    </Column>
                </Wrapper>
            )}
        </Column>
    );
};
