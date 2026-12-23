import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import styled from 'styled-components';

import { selectRouterUrl } from '@suite/router';

import { useGuide } from '#src/hooks/guide/useGuide';

import { SidePanelContent } from './SidePanelContent';
import { useCloseSidePanelOnEscape } from './useCloseSidePanelOnEscape';
import { useSidePanel } from './useSidePanel';
import { PANEL_RADIUS, SIDE_PANEL_WIDTH } from '../layout/northStarLayoutConstants';
import { selectIsSidePanelHostedByPage } from '../state/northStarSlice';

const Panel = styled(motion.aside)`
    display: flex;
    flex: 0 0 ${SIDE_PANEL_WIDTH}px;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    border-radius: ${PANEL_RADIUS}px;
    border: 1px solid ${({ theme }) => theme.surfaceBorderSunken};
    background: ${({ theme }) => theme.surfaceFillPage};
`;

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The side panel next to the page: a panel of its own that narrows the page instead of covering
 * it. The page keeps its scroll position because nothing in it is re-mounted.
 */
export const SidePanelHost = () => {
    const routerUrl = useSelector(selectRouterUrl);
    const isHostedByPage = useSelector(selectIsSidePanelHostedByPage);
    const { sidePanel, closeSidePanel } = useSidePanel();
    const { isGuideOpen, closeGuide } = useGuide();
    const shouldReduceMotion = useReducedMotion();

    const isOpen = sidePanel !== null;

    useCloseSidePanelOnEscape({ isOpen: isOpen && !isHostedByPage, onClose: closeSidePanel });

    // Going to another page closes the panel.
    useEffect(
        () => () => {
            closeSidePanel();
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps -- Only a page change may close it.
        [routerUrl],
    );

    // The Guide lives on the same side, so the two take turns.
    useEffect(() => {
        if (isOpen && isGuideOpen) {
            closeGuide();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- Reacts to the panel opening only.
    }, [isOpen]);

    useEffect(() => {
        if (isGuideOpen && isOpen) {
            closeSidePanel();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- Reacts to the Guide opening only.
    }, [isGuideOpen]);

    return (
        <AnimatePresence initial={false}>
            {sidePanel !== null && !isHostedByPage && (
                <Panel
                    key="north-star-side-panel"
                    data-testid="@north-star/side-panel"
                    initial={shouldReduceMotion ? false : { opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0, transition: { duration: 0.28, ease: EASE } }}
                    exit={
                        shouldReduceMotion
                            ? { opacity: 0, transition: { duration: 0 } }
                            : { opacity: 0, x: 24, transition: { duration: 0.22, ease: EASE } }
                    }
                >
                    <SidePanelContent content={sidePanel} onClose={closeSidePanel} />
                </Panel>
            )}
        </AnimatePresence>
    );
};
