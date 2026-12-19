import { type BuyTradeStatus } from 'invity-api';

import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { Column, Paragraph, type StepListItemState } from '@trezor/components';

import { DetailProgress } from '../../../components/Detail/DetailProgress';
import { DetailStatusLink } from '../../../components/Detail/DetailStatusLink';
import { DetailStep } from '../../../components/Detail/DetailStep';
import { getDetailStepState } from '../../../utils/detailProgress';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';
import { getBuyDetailHeaderMessages, getBuyDetailProgress } from '../utils/buyDetailUtils';

const getPaymentStepTitleId = (state: StepListItemState): TranslationKey =>
    state === 'active'
        ? 'TR_BUY_DETAIL_WAITING_FOR_USER_TITLE'
        : 'TR_BUY_DETAIL_PAYMENT_SUCCESSFUL_TITLE';

const getPaymentStepDescriptionId = (tradeStatus: BuyTradeStatus | undefined): TranslationKey =>
    tradeStatus === 'SUBMITTED'
        ? 'TR_BUY_DETAIL_SUBMITTED_TEXT'
        : 'TR_BUY_DETAIL_WAITING_FOR_USER_TEXT';

const getProcessingStepTitleId = (state: StepListItemState): TranslationKey => {
    switch (state) {
        case 'active':
            return 'TR_TRADING_DETAIL_PROCESSING';
        case 'done':
            return 'TR_TRADING_DETAIL_PROCESSED';
        case 'default':
        case 'pending':
            return 'TR_TRADING_DETAIL_WILL_PROCESS';
    }
};

export const BuyDetailProgress = () => {
    const { trade, providerName, providerLogoUrl, statusUrl } = useBuyDetailTrade();
    const { translationString } = useTranslation();

    const tradeStatus = trade?.data.status;
    const { title, description } = getBuyDetailHeaderMessages(tradeStatus);
    const progress = getBuyDetailProgress(tradeStatus);
    const paymentStepState = getDetailStepState(progress, 'customerAction');
    const processingStepState = getDetailStepState(progress, 'providerProcessing');
    const type = translationString('TR_BUY').toLowerCase();

    return (
        <DetailProgress
            title={<Translation id={title} values={{ type }} />}
            description={<Translation id={description} values={{ type }} />}
        >
            <DetailStep
                state={paymentStepState}
                title={<Translation id={getPaymentStepTitleId(paymentStepState)} />}
            >
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation
                        id={getPaymentStepDescriptionId(tradeStatus)}
                        values={{ providerName }}
                    />
                </Paragraph>
            </DetailStep>
            <DetailStep
                state={processingStepState}
                title={
                    <Translation
                        id={getProcessingStepTitleId(processingStepState)}
                        values={{ providerName, type }}
                    />
                }
            >
                <Column gap={12} alignItems="flex-start">
                    {!!statusUrl && (
                        <DetailStatusLink
                            url={statusUrl}
                            providerName={providerName}
                            logoUrl={providerLogoUrl}
                            priority={processingStepState === 'active' ? 'primary' : 'secondary'}
                        />
                    )}
                </Column>
            </DetailStep>
        </DetailProgress>
    );
};
