import type { Experiments, ExperimentsItem } from '@suite-common/suite-types';
import { getIntegerInRangeFromString } from '@trezor/utils';

type ExperimentsGroupsType = ExperimentsItem['groups'];
type ExperimentsGroupType = ExperimentsGroupsType[number];

type ExperimentGetGroupByInclusion = {
    groups: ExperimentsGroupsType;
    inclusion: number;
};

/**
 * @returns number between 0 and 99 generated from instanceId and experimentId
 */
export const getInclusionFromInstanceId = (instanceId: string, experimentId: string) => {
    const combinedId = `${instanceId}-${experimentId}`;

    return getIntegerInRangeFromString(combinedId, 100);
};

export function buildExperimentGroupRanges(groups: ExperimentsGroupsType) {
    let cursor = 0;

    return groups.map(group => {
        const start = cursor;
        const end = cursor + group.percentage;
        cursor = end;

        return { group, range: { start, end } };
    });
}

export const getExperimentGroupByInclusion = ({
    groups,
    inclusion,
}: ExperimentGetGroupByInclusion): ExperimentsGroupType | undefined => {
    if (inclusion < 0 || inclusion > 99) throw new Error('inclusion must be in [0, 99]');

    const extendedExperiment = buildExperimentGroupRanges(groups);

    return extendedExperiment.find(
        group => group.range.start <= inclusion && inclusion < group.range.end,
    )?.group;
};

// Derive buckets on the client so the owner never receives or persists the analytics identifier.
export const getExperimentInclusions = (instanceId: string | undefined, ids: string[]) =>
    instanceId
        ? Object.fromEntries(ids.map(id => [id, getInclusionFromInstanceId(instanceId, id)]))
        : {};

type AssignExperimentsParams = {
    experiments?: Experiments[];
    validExperiments: string[];
    inclusions?: Record<string, number>;
    overrides?: Record<string, number>;
};

export const assignExperiments = ({
    experiments,
    validExperiments,
    inclusions,
    overrides,
}: AssignExperimentsParams) => {
    const assignments: Record<string, ExperimentsGroupType> = {};
    const telemetryVariants: Array<{ id: string; variant: string }> = [];
    const valid = new Set(validExperiments);
    for (const {
        experiment: { id, groups },
    } of experiments ?? []) {
        const inclusion = inclusions?.[id];
        const override = overrides?.[id];
        const telemetry =
            typeof inclusion === 'number'
                ? getExperimentGroupByInclusion({ groups, inclusion })
                : undefined;
        if (telemetry && valid.has(id)) telemetryVariants.push({ id, variant: telemetry.variant });
        const assigned =
            typeof override === 'number'
                ? getExperimentGroupByInclusion({ groups, inclusion: override })
                : telemetry;
        if (assigned) assignments[id] = assigned;
    }

    return { assignments, telemetryVariants };
};
