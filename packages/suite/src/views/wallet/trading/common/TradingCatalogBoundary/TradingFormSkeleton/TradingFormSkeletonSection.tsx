import { Column, Row, Skeleton } from '@trezor/components';

import {
    TRADING_AMOUNT_HEIGHT,
    TRADING_AMOUNT_SKELETON_WIDTH,
    TRADING_BASE_CURRENCY_SKELETON_WIDTH,
} from '../../TradingForm/tradingFormInputsUtils';

type TradingFormSkeletonSectionProps = {
    hasBalance?: boolean;
    shouldAnimate: boolean;
};

export const TradingFormSkeletonSection = ({
    hasBalance = false,
    shouldAnimate,
}: TradingFormSkeletonSectionProps) => (
    <Column gap={8} padding={{ horizontal: 20, vertical: 16 }} alignItems="stretch">
        <Row minHeight={20} alignItems="center">
            <Skeleton width={56} height={14} animate={shouldAnimate} />
        </Row>
        <Column gap={4} alignItems="stretch">
            <Row gap={12} justifyContent="space-between" alignItems="center">
                <Skeleton
                    width={TRADING_AMOUNT_SKELETON_WIDTH}
                    height={TRADING_AMOUNT_HEIGHT}
                    animate={shouldAnimate}
                />
                <Skeleton width={120} height={40} borderRadius={12} animate={shouldAnimate} />
            </Row>
            <Row gap={8} justifyContent="space-between" alignItems="center" minHeight={20}>
                <Skeleton
                    width={TRADING_BASE_CURRENCY_SKELETON_WIDTH}
                    height={14}
                    animate={shouldAnimate}
                />
                {hasBalance && <Skeleton width={92} height={14} animate={shouldAnimate} />}
            </Row>
        </Column>
    </Column>
);
