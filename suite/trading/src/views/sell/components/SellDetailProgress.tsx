import { Translation, useTranslation } from '@suite/intl';
import { Column, Paragraph } from '@trezor/components';

import { SellDetailTxId } from './SellDetailTxId';
import { DetailProgress } from '../../../components/Detail/DetailProgress';
import { DetailSendingStep } from '../../../components/Detail/DetailSendingStep';
import { DetailStatusLink } from '../../../components/Detail/DetailStatusLink';
import { DetailStep } from '../../../components/Detail/DetailStep';
import { useDetailTxEstimatedTime } from '../../../hooks/useDetailTxEstimatedTime';
import { getDetailStepState, getProcessingStepTitleId } from '../../../utils/detailProgress';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';
import { getSellDetailHeaderMessages, getSellDetailProgress } from '../utils/sellDetailUtils';

export const SellDetailProgress = () => {
    const { tradeStatus, sendAccount, txId, providerName, providerLogoUrl, statusUrl } =
        useSellDetailTrade();
    const { translationString } = useTranslation();
    const estimatedTime = useDetailTxEstimatedTime(sendAccount?.symbol);

    const { title, description } = getSellDetailHeaderMessages(tradeStatus);
    const progress = getSellDetailProgress(tradeStatus);
    const processingStepState = getDetailStepState(progress, 'providerProcessing');
    const type = translationString('TR_TRADING_SELL').toLowerCase();

    return (
        <DetailProgress
            title={<Translation id={title} values={{ type }} />}
            description={<Translation id={description} values={{ type }} />}
        >
            <DetailSendingStep
                state={getDetailStepState(progress, 'customerAction')}
                estimatedTime={estimatedTime}
                txId={txId ? <SellDetailTxId value={txId} /> : undefined}
            />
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
                    <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation
                            id="TR_SELL_DETAIL_PROCESSING_TEXT"
                            values={{ providerName }}
                        />
                    </Paragraph>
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
