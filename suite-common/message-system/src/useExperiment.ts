import { useSelector } from 'react-redux';

import { selectExperimentAssignments, selectExperimentById } from './messageSystemSelectors';
import type { ExperimentId } from './messageSystemTypes';

type UseIsExperimentVariantActiveParams = {
    experimentId: ExperimentId;
    variant: string;
};

export const useExperiment = (experimentId: ExperimentId) => {
    const experiment = useSelector(selectExperimentById(experimentId));
    const assignments = useSelector(selectExperimentAssignments);
    const activeExperimentVariant = experiment ? assignments?.[experimentId] : undefined;

    return {
        experiment,
        activeExperimentVariant,
    };
};

export const useIsExperimentVariantActive = ({
    experimentId,
    variant,
}: UseIsExperimentVariantActiveParams): boolean => {
    const { activeExperimentVariant } = useExperiment(experimentId);

    return activeExperimentVariant?.variant === variant;
};
