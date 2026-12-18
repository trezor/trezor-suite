import { selectShouldAnimateLoadingSkeleton } from '@suite/ui-animations';
import { Box, Column, Row, Skeleton } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TradingFormSkeletonSection } from './TradingFormSkeletonSection';
import { TradingFormCard } from '../../TradingForm/TradingFormCard';

export const TradingFormSkeleton = () => {
    const shouldAnimate = useSelector(selectShouldAnimateLoadingSkeleton);

    return (
        <Column
            gap={20}
            width="100%"
            maxWidth={400}
            alignSelf="center"
            alignItems="stretch"
            data-testid="@trading/form-skeleton"
        >
            <TradingFormCard>
                <TradingFormSkeletonSection hasBalance shouldAnimate={shouldAnimate} />
                <TradingFormSkeletonSection shouldAnimate={shouldAnimate} />
            </TradingFormCard>
            <TradingFormCard>
                <Box padding={{ vertical: 20, horizontal: 16 }}>
                    <Row gap={16} justifyContent="space-between" alignItems="center" minHeight={20}>
                        <Skeleton width={100} height={14} animate={shouldAnimate} />
                        <Skeleton width={80} height={14} animate={shouldAnimate} />
                    </Row>
                </Box>
            </TradingFormCard>
        </Column>
    );
};
