import { type TranslationKey } from '@suite/intl';
import { type StepListItemState } from '@trezor/components';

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

export const getProcessingStepTitleId = (state: StepListItemState): TranslationKey => {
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
