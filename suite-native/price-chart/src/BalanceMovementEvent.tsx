import { useDerivedValue, withSpring } from 'react-native-reanimated';

import { Circle, Group } from '@shopify/react-native-skia';

import type { BalanceMovement } from '@suite-common/price-chart';
import type { NetworkSymbol } from '@suite-common/wallet-config';
import type { EventComponentProps } from '@suite-native/react-native-graph';

/** Colors come with the payload: the Skia canvas has no access to the theme context. */
export type BalanceMovementEventPayload = BalanceMovement & {
    networkSymbol: NetworkSymbol;
    dotColor: string;
    ringColor: string;
};

const DOT_RADIUS = 3;
const ACTIVE_DOT_RADIUS = 5;
const RING_WIDTH = 2;

export const BalanceMovementEvent = ({
    isGraphActive,
    fingerX,
    eventX,
    eventY,
    dotColor,
    ringColor,
}: EventComponentProps<BalanceMovementEventPayload>) => {
    const dotRadius = useDerivedValue(() =>
        withSpring(
            isGraphActive.value && Math.abs(fingerX.value - eventX) < ACTIVE_DOT_RADIUS
                ? ACTIVE_DOT_RADIUS
                : DOT_RADIUS,
        ),
    );
    const ringRadius = useDerivedValue(() => dotRadius.value + RING_WIDTH);

    return (
        <Group>
            <Circle cx={eventX} cy={eventY} r={ringRadius} color={ringColor} />
            <Circle cx={eventX} cy={eventY} r={dotRadius} color={dotColor} />
        </Group>
    );
};
