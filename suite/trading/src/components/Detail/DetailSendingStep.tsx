import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Column, InfoItem, type StepListItemState } from '@trezor/components';

import { DetailStep } from './DetailStep';
import { DetailTxIdRow } from './DetailTxIdRow';

type DetailSendingStepProps = {
    state: StepListItemState;
    estimatedTime?: string;
    txId?: ReactNode;
};

export const DetailSendingStep = ({ state, estimatedTime, txId }: DetailSendingStepProps) => (
    <DetailStep
        state={state}
        title={
            <Translation
                id={
                    state === 'active'
                        ? 'TR_TRADING_DETAIL_SENDING_TRANSACTION'
                        : 'TR_TRADING_DETAIL_TRANSACTION_SENT'
                }
            />
        }
        doneContent={txId}
    >
        {(!!txId || !!estimatedTime) && (
            <Column gap={8}>
                {!!estimatedTime && (
                    <InfoItem label={<Translation id="TR_ESTIMATED_TIME" />} direction="row">
                        {estimatedTime}
                    </InfoItem>
                )}
                {!!txId && <DetailTxIdRow>{txId}</DetailTxIdRow>}
            </Column>
        )}
    </DetailStep>
);
