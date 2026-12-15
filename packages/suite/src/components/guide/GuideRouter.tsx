import { useCallback, useState } from 'react';
import { FreeFocusInside } from 'react-focus-lock';

import { AnimatePresence, motion } from 'framer-motion';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type ActiveView, type DeviceKey } from '@suite-common/suite-types';
import { Box, Modal, ResizableBox, variables } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { useOnce } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';
import { zIndices } from '@trezor/theme';
import { exhaustive } from '@trezor/type-utils';

import { setWidth as setGuideWidth } from '#src/actions/suite/guideActions';
import { MIN_CONTENT_WIDTH } from '#src/constants/suite/layout';
import { GUIDE_ANIMATION_DURATION_MS, useGuide } from '#src/hooks/guide/useGuide';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectGuideView, selectGuideWidth } from '#src/selectors/suite/guideSelectors';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';

import { Feedback } from './Feedback';
import { Guide } from './Guide';
import { GuideArticle } from './GuideArticle';
import { GuideCategory } from './GuideCategory';
import { GuideShortcuts } from './GuideShortcuts';
import { SupportFeedbackSelection } from './SupportFeedbackSelection';

const getGuideContent = (activeView: ActiveView, deviceKey: DeviceKey | undefined) => {
    switch (activeView) {
        case 'GUIDE_ARTICLE':
            return <GuideArticle />;
        case 'GUIDE_CATEGORY':
            return <GuideCategory />;
        case 'SUPPORT_FEEDBACK_SELECTION':
            return <SupportFeedbackSelection deviceKey={deviceKey} />;
        case 'FEEDBACK_BUG':
            return <Feedback type="BUG" deviceKey={deviceKey} />;
        case 'FEEDBACK_SUGGESTION':
            return <Feedback type="SUGGESTION" deviceKey={deviceKey} />;
        case 'GUIDE_DEFAULT':
            return <Guide />;
        case 'KEYBOARD_SHORTCUTS':
            return <GuideShortcuts deviceKey={deviceKey} />;
        default:
            exhaustive(activeView);
    }
};

export const GuideRouter = () => {
    const activeView = useSelector(selectGuideView);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const storedWidth = useSelector(selectGuideWidth);
    const { isGuideOpen, closeGuide, isGuideOnTop } = useGuide();
    const { contentWidth } = useResponsiveContext();
    const { dispatch } = useServices(injectDispatch);

    const [width, setWidth] = useState(storedWidth);
    const [isResizing, setIsResizing] = useState(false);
    const [maxResizableGuideWidth, setMaxResizableGuideWidth] = useState<number>(
        variables.LAYOUT_SIZE.GUIDE_PANEL_MAX_WIDTH,
    );

    // if guide is open, do not animate guide opening if transitioning between onboarding, welcome and suite layout
    const isFirstRender = useOnce(isGuideOpen, false);

    const handleResizeMove = useCallback((nextWidth: number) => {
        setWidth(nextWidth);
    }, []);

    const handleResizeEnd = useCallback(
        (nextWidth: number) => {
            dispatch(setGuideWidth(nextWidth));
        },
        [dispatch],
    );

    const content = (
        <motion.div
            data-testid="@guide/panel"
            style={{ overflow: 'hidden' }}
            initial={{
                width: isFirstRender ? width : 0,
            }}
            animate={{
                width,
                transition: {
                    duration: isResizing ? 0 : GUIDE_ANIMATION_DURATION_MS / 1000,
                    bounce: 0,
                },
            }}
            exit={{
                width: 0,
                transition: {
                    duration: GUIDE_ANIMATION_DURATION_MS / 1000,
                    bounce: 0,
                },
            }}
        >
            <ResizableBox
                directions={['left']}
                width={width}
                forcedWidth={width}
                minWidth={variables.LAYOUT_SIZE.GUIDE_PANEL_MIN_WIDTH}
                maxWidth={maxResizableGuideWidth}
                onResizeStart={() => {
                    setIsResizing(true);
                    // Cap growth so contentWidth can't shrink below MIN_CONTENT_WIDTH.
                    // Captured at gesture start to stay stable despite ResizeObserver debounce lag.
                    const limit =
                        contentWidth != null
                            ? width + contentWidth - MIN_CONTENT_WIDTH
                            : variables.LAYOUT_SIZE.GUIDE_PANEL_MAX_WIDTH;
                    setMaxResizableGuideWidth(
                        Math.min(
                            variables.LAYOUT_SIZE.GUIDE_PANEL_MAX_WIDTH,
                            Math.max(width, limit),
                        ),
                    );
                }}
                onResizeStop={() => {
                    setIsResizing(false);
                    setMaxResizableGuideWidth(variables.LAYOUT_SIZE.GUIDE_PANEL_MAX_WIDTH);
                }}
                onWidthResizeMove={handleResizeMove}
                onWidthResizeEnd={handleResizeEnd}
                zIndex={zIndices.guide}
            >
                <Box height="100dvh" maxWidth="100vw" overflow="hidden auto">
                    {activeView && getGuideContent(activeView, selectedDeviceKey)}
                </Box>
            </ResizableBox>
        </motion.div>
    );

    return (
        <AnimatePresence>
            {isGuideOpen &&
                (isGuideOnTop ? (
                    <Modal.Backdrop
                        alignment={{ x: 'end', y: 'center' }}
                        padding={0}
                        onClick={closeGuide}
                        zIndex={zIndices.guide}
                    >
                        {content}
                    </Modal.Backdrop>
                ) : (
                    <FreeFocusInside>{content}</FreeFocusInside>
                ))}
        </AnimatePresence>
    );
};
