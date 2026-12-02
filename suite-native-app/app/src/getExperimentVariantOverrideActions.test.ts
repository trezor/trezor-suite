import { ExperimentId, messageSystemActions } from '@suite-common/message-system';

import { getExperimentVariantOverrideActions } from './getExperimentVariantOverrideActions';

describe('getExperimentVariantOverrideActions', () => {
    it.each([undefined, null, 'not json', 42])('returns no actions for %p', experimentVariants => {
        expect(getExperimentVariantOverrideActions(experimentVariants)).toEqual([]);
    });

    it('pins variants passed as an object keyed by experiment name', () => {
        expect(
            getExperimentVariantOverrideActions({
                assetFirstHomeTableMobile: 'B',
                tradingFeedbackForm: 'A',
            }),
        ).toEqual([
            messageSystemActions.setExperimentVariantOverride({
                id: ExperimentId.assetFirstHomeTableMobile,
                variant: 'B',
            }),
            messageSystemActions.setExperimentVariantOverride({
                id: ExperimentId.tradingFeedbackForm,
                variant: 'A',
            }),
        ]);
    });

    it('pins variants passed as a serialized object', () => {
        expect(
            getExperimentVariantOverrideActions(JSON.stringify({ assetFirstHomeTableMobile: 'B' })),
        ).toEqual([
            messageSystemActions.setExperimentVariantOverride({
                id: ExperimentId.assetFirstHomeTableMobile,
                variant: 'B',
            }),
        ]);
    });

    it('ignores unknown experiment names and non-string variants', () => {
        expect(
            getExperimentVariantOverrideActions({
                unknownExperiment: 'A',
                assetFirstHomeTableMobile: 1,
            }),
        ).toEqual([]);
    });
});
