import styled, { keyframes } from 'styled-components';

import {
    type TransactionDisplayAsset,
    type TransactionDisplayIcon,
    type TransactionDisplayIntent,
} from '@suite-common/wallet-core';
import { IconCircle } from '@trezor/components';

import { getTransactionDisplayIconComponent } from '#src/utils/wallet/transactionIconUtils';

import { TransactionAssetBadge } from './TransactionAssetBadge';

const CIRCLE_SIZE = 40;
const RING_WIDTH = 3;
const RING_RADIUS = (CIRCLE_SIZE - RING_WIDTH) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const rotate = keyframes`
    to {
        transform: rotate(360deg);
    }
`;

const Wrapper = styled.div`
    position: relative;
    display: flex;
    flex: none;
    width: ${CIRCLE_SIZE}px;
    height: ${CIRCLE_SIZE}px;
`;

const PendingRing = styled.svg`
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    color: ${({ theme }) => theme.elementFillWarningBold};
    animation: ${rotate} 1s linear infinite;

    @media (prefers-reduced-motion: reduce) {
        animation-duration: 4s;
    }
`;

export type TransactionIconCircleProps = {
    icon: TransactionDisplayIcon;
    intent: TransactionDisplayIntent;
    isPending: boolean;
    badgeAsset?: TransactionDisplayAsset;
};

/**
 * The icon of a transaction as its classifier (`getTransactionDisplay`) describes it. The list
 * row and the detail header both render this, so one transaction looks the same in both.
 */
export const TransactionIconCircle = ({
    icon,
    intent,
    isPending,
    badgeAsset,
}: TransactionIconCircleProps) => (
    <Wrapper data-testid={`@transaction-icon/${icon}`}>
        <IconCircle
            icon={getTransactionDisplayIconComponent(icon)}
            intent={intent}
            size={CIRCLE_SIZE}
        />
        {/* A pending transaction keeps the glyph of its type; only the ring says it is pending. */}
        {isPending && (
            <PendingRing
                viewBox={`0 0 ${CIRCLE_SIZE} ${CIRCLE_SIZE}`}
                aria-hidden
                data-testid="@transaction-icon/pending-ring"
            >
                <circle
                    cx={CIRCLE_SIZE / 2}
                    cy={CIRCLE_SIZE / 2}
                    r={RING_RADIUS}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={RING_WIDTH}
                    strokeLinecap="round"
                    strokeDasharray={`${RING_CIRCUMFERENCE * 0.75} ${RING_CIRCUMFERENCE}`}
                />
            </PendingRing>
        )}
        {badgeAsset !== undefined && <TransactionAssetBadge asset={badgeAsset} />}
    </Wrapper>
);
