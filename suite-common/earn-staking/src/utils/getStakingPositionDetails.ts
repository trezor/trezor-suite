import type { StakingPosition, StakingPositionDetails } from '@suite-common/earn-staking-common';

export type StakingPositionDetailsOfKind<TKind extends StakingPositionDetails['kind']> = Extract<
    StakingPositionDetails,
    { kind: TKind }
>;

const isStakingPositionDetailsOfKind = <TKind extends StakingPositionDetails['kind']>(
    details: StakingPositionDetails,
    kind: TKind,
): details is StakingPositionDetailsOfKind<TKind> => details.kind === kind;

export const getStakingPositionDetails = <TKind extends StakingPositionDetails['kind']>(
    position: StakingPosition | null,
    kind: TKind,
): StakingPositionDetailsOfKind<TKind> | null => {
    const details = position?.details ?? null;

    return details !== null && isStakingPositionDetailsOfKind(details, kind) ? details : null;
};
