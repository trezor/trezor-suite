import { type SignVerifyOutcome } from '@suite-common/sign-verify';
import { Badge } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

const outcomeBadges = {
    signed: { icon: 'check', labelId: 'signAndVerify.results.signed', intent: 'brand' },
    verified: { icon: 'check', labelId: 'signAndVerify.results.verified', intent: 'brand' },
    failed: { icon: 'warningCircle', labelId: 'signAndVerify.results.failed', intent: 'critical' },
} as const satisfies Record<Exclude<SignVerifyOutcome, 'idle'>, unknown>;

type OutcomeBadgeProps = {
    outcome: Exclude<SignVerifyOutcome, 'idle'>;
};

export const OutcomeBadge = ({ outcome }: OutcomeBadgeProps) => {
    const { icon, labelId, intent } = outcomeBadges[outcome];

    return <Badge icon={icon} label={<Translation id={labelId} />} intent={intent} />;
};
