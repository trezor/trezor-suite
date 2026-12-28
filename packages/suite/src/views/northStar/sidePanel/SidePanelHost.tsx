import { useSelector } from 'react-redux';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import styled from 'styled-components';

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
 * it. The page keeps its scroll position because nothing in it is re-mounted. Changing the page
 * or opening the Guide closes it, which the state handles where those happen.
 */
export const SidePanelHost = () => {
    const isHostedByPage = useSelector(selectIsSidePanelHostedByPage);
    const { sidePanel, closeSidePanel } = useSidePanel();
    const shouldReduceMotion = useReducedMotion();

    const isOpen = sidePanel !== null;

    useCloseSidePanelOnEscape({ isOpen: isOpen && !isHostedByPage, onClose: closeSidePanel });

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
