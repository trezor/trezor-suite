import type { ExperimentId } from './messageSystemTypes';

export {
    getInclusionFromInstanceId,
    buildExperimentGroupRanges,
    getExperimentGroupByInclusion,
} from '@suite-common/message-system-core';

export const formatExperimentVariantsForAnalytics = (
    experimentVariants: Array<{ name: keyof typeof ExperimentId; variant: string }>,
): string[] => experimentVariants.map(({ name, variant }) => `${name}:${variant}`);
