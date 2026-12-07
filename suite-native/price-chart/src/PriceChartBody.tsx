import { useState } from 'react';

import { useSetAtom } from 'jotai';

import { findClosestBalanceMovement, getBalanceMovementMaxGap } from '@suite-common/price-chart';
import { Translation } from '@suite-native/intl';
import { type GraphEvent, type GraphPoint, LineGraph } from '@suite-native/react-native-graph';
import { useNativeStyles } from '@trezor/styles-native';

import { BalanceMovementEvent, type BalanceMovementEventPayload } from './BalanceMovementEvent';
import { GraphExtremesProvider } from './GraphExtremesContext';
import { HighExtremeLabel } from './HighExtremeLabel';
import { LowExtremeLabel } from './LowExtremeLabel';
import { PriceChartNote } from './PriceChartNote';
import { PriceSelectionTooltip } from './PriceSelectionTooltip';
import { SelectionDotWithLine } from './SelectionDotWithLine';
import { priceChartGraphStyle } from './priceChartGraphStyle';
import { selectedBalanceMovementAtom } from './selectedBalanceMovementAtom';
import { selectedPricePointAtom } from './selectedPricePointAtom';

type PriceChartBodyProps = {
    points: GraphPoint[];
    events: GraphEvent<BalanceMovementEventPayload>[];
    isLoading: boolean;
    isError: boolean;
    isEmpty: boolean;
};

const PAN_GESTURE_DELAY = 16;

export const PriceChartBody = ({
    points,
    events,
    isLoading,
    isError,
    isEmpty,
}: PriceChartBodyProps) => {
    const {
        applyStyle,
        utils: { colors, spacings },
    } = useNativeStyles();
    const [isScrubbing, setIsScrubbing] = useState(false);
    const setSelectedPricePoint = useSetAtom(selectedPricePointAtom);
    const setSelectedBalanceMovement = useSetAtom(selectedBalanceMovementAtom);

    const handleGestureStart = () => setIsScrubbing(true);
    const handleGestureEnd = () => {
        setIsScrubbing(false);
        setSelectedPricePoint(null);
        setSelectedBalanceMovement(null);
    };
    const handlePointSelected = (point: GraphPoint) => {
        setSelectedPricePoint(point);

        const interval = (points.at(-1)?.date.getTime() ?? 0) - (points.at(0)?.date.getTime() ?? 0);
        // Markers are more than the gap apart, so each owns the line within half of it.
        const maxDistance = getBalanceMovementMaxGap(interval) / 2;
        setSelectedBalanceMovement(
            findClosestBalanceMovement(
                events.map(({ payload }) => payload),
                point.date.getTime(),
                maxDistance,
            ),
        );
    };

    if (isError) {
        return (
            <PriceChartNote testID="@price-chart/error">
                <Translation id="graph.priceHistoryError" />
            </PriceChartNote>
        );
    }

    if (isEmpty) {
        return (
            <PriceChartNote testID="@price-chart/empty">
                <Translation id="graph.priceHistoryEmpty" />
            </PriceChartNote>
        );
    }

    return (
        <GraphExtremesProvider points={points} isHidden={isScrubbing}>
            <LineGraph
                animated
                BottomAxisLabel={LowExtremeLabel}
                color={colors.borderBrand}
                enablePanGesture
                EventComponent={BalanceMovementEvent}
                events={events}
                lineThickness={2}
                loading={isLoading}
                loadingLineColor={colors.borderNeutral}
                onGestureEnd={handleGestureEnd}
                onGestureStart={handleGestureStart}
                onPointSelected={handlePointSelected}
                panGestureDelay={PAN_GESTURE_DELAY}
                points={points}
                SelectionDot={SelectionDotWithLine}
                SelectionTooltip={PriceSelectionTooltip}
                style={applyStyle(priceChartGraphStyle)}
                TopAxisLabel={HighExtremeLabel}
                verticalPadding={spacings.sp8}
            />
        </GraphExtremesProvider>
    );
};
