import { useEffect, useRef, useState } from 'react';

import styled from 'styled-components';

import { Translation } from '@suite/intl';
import { Button, Row } from '@trezor/components';

import { MultichainAssetRow } from './MultichainAssetRow';
import { type MultichainAssetKey } from '../multichainAccounts/multichainAccountTypes';

/** How many rows a long list renders at first, and adds each time its end comes near. */
export const ASSET_LIST_PART_SIZE = 30;

const STAGGERED_ROW_COUNT = 8;
const STAGGER_STEP_MS = 30;
// The next part is rendered while the end of the list is still this far below the screen.
const LOAD_AHEAD_PX = 600;
const FOCUSABLE = 'button, a[href], [tabindex]:not([tabindex="-1"])';

const List = styled.div`
    position: relative;
`;

// The first rows fade in one after another; the rest appear with the last of them, so a long
// account does not keep the user waiting.
const Item = styled.div<{ $order: number; $isStaggered: boolean }>`
    @media (prefers-reduced-motion: no-preference) {
        animation: ${({ $isStaggered }) =>
            $isStaggered ? 'north-star-asset-in 200ms ease-out both' : 'none'};
        animation-delay: ${({ $order }) =>
            Math.min($order, STAGGERED_ROW_COUNT - 1) * STAGGER_STEP_MS}ms;
    }

    @keyframes north-star-asset-in {
        from {
            opacity: 0;
            transform: translateY(4px);
        }

        to {
            opacity: 1;
            transform: none;
        }
    }
`;

// Reaches up from the end of the list, so that it comes into view ahead of the last rows. It is
// what the observer watches; being positioned, it takes no room and needs no measuring.
const LoadAhead = styled.div`
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: ${LOAD_AHEAD_PX}px;
    pointer-events: none;
`;

type MultichainAssetListProps = {
    assetKeys: readonly MultichainAssetKey[];
    /** The first rows fade in one after another, as when an account opens on Home. */
    isStaggered?: boolean;
    'data-testid'?: string;
};

/**
 * The asset rows of one account. A long list is rendered in parts: the first rows at once, the
 * following ones as the user scrolls towards the end, so opening an account with hundreds of
 * assets stays quick. The button at the end shows everything in one go; it is how the keyboard
 * reaches the rest, and what is left where nothing can watch the scrolling.
 */
export const MultichainAssetList = ({
    assetKeys,
    isStaggered = false,
    'data-testid': dataTestId,
}: MultichainAssetListProps) => {
    const [shownCount, setShownCount] = useState(ASSET_LIST_PART_SIZE);
    const listRef = useRef<HTMLDivElement>(null);
    const loadAheadRef = useRef<HTMLDivElement>(null);
    const hasMore = shownCount < assetKeys.length;

    useEffect(() => {
        const loadAhead = loadAheadRef.current;

        if (!hasMore || loadAhead === null || typeof IntersectionObserver === 'undefined') {
            return;
        }

        // Observing anew after each part reports straight away whether the end is still near,
        // so the parts keep coming until the list reaches past the screen.
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                setShownCount(count => count + ASSET_LIST_PART_SIZE);
            }
        });

        observer.observe(loadAhead);

        return () => observer.disconnect();
    }, [hasMore, shownCount]);

    const showAll = () => {
        const firstNewOrder = shownCount;

        setShownCount(assetKeys.length);
        // The button is gone once the rows are in: the first of them takes over its focus. A
        // click is rendered before the next frame, so the row is there when the frame comes.
        requestAnimationFrame(() => {
            const row = listRef.current?.querySelector(`[data-asset-order="${firstNewOrder}"]`);
            const target = row?.querySelector(FOCUSABLE);

            if (target instanceof HTMLElement) {
                target.focus();
            }
        });
    };

    return (
        <List ref={listRef} data-testid={dataTestId}>
            {assetKeys.slice(0, shownCount).map((assetKey, order) => (
                <Item
                    key={assetKey}
                    $order={order}
                    // Rows of a later part come as the user scrolls: they are simply there.
                    $isStaggered={isStaggered && order < ASSET_LIST_PART_SIZE}
                    data-asset-order={order}
                >
                    <MultichainAssetRow assetKey={assetKey} />
                </Item>
            ))}
            {hasMore && (
                <>
                    <LoadAhead ref={loadAheadRef} aria-hidden />
                    <Row justifyContent="center" padding={{ top: 8, bottom: 8 }}>
                        <Button
                            size="small"
                            intent="neutral"
                            priority="secondary"
                            onClick={showAll}
                            data-testid="@north-star/asset-list/show-all"
                        >
                            <Translation
                                id="TR_NS_SHOW_ALL_ASSETS"
                                values={{ count: assetKeys.length }}
                            />
                        </Button>
                    </Row>
                </>
            )}
        </List>
    );
};
