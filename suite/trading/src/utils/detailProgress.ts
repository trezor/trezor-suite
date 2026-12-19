import { type TranslationKey } from '@suite/intl';
import { type StepListItemState } from '@trezor/components';

// TEMPORARY(copy): packages/suite/src/views/wallet/trading/common/TradingDetail/utils.ts → @suite/trading
export type DetailHeaderMessages = { title: TranslationKey; description: TranslationKey };

export type DetailProgressPhase = 'customerAction' | 'providerProcessing' | 'completed';

export type DetailStepPosition = Exclude<DetailProgressPhase, 'completed'>;

export const processingHeaderMessages: DetailHeaderMessages = {
    title: 'TR_TRADING_HEADER_PROCESSING_TITLE',
    description: 'TR_TRADING_HEADER_PROCESSING_DESCRIPTION',
};

export const getDetailStepState = (
    progress: DetailProgressPhase,
    stepPosition: DetailStepPosition,
): StepListItemState => {
    if (progress === 'completed') {
        return 'done';
    }

    if (stepPosition === 'customerAction') {
        return progress === 'customerAction' ? 'active' : 'done';
    }

    return progress === 'providerProcessing' ? 'active' : 'pending';
};
