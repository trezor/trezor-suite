import { type FocusEvent, useEffect, useState } from 'react';

import { type BezierDefinition, type Variants, motion } from 'framer-motion';
import styled from 'styled-components';

import { Box, Column, Grid, Row } from '@trezor/components';

import { CarouselIndicator } from './CarouselIndicator';

const Slide = styled(motion.div)`
    grid-area: 1 / 1;
    width: 100%;
`;

const slideTransition = {
    duration: 0.6,
    ease: [0.25, 0.46, 0.45, 0.94] as BezierDefinition,
};

// All slides stay mounted in one grid cell, so the carousel is as tall as its tallest banner and
// keeps its height when it switches to a banner whose text wraps to fewer lines.
const slideVariants = {
    entering: (direction: number) => ({ x: [`${direction * 100}%`, '0%'] }),
    returning: { x: '0%' },
    leaving: (direction: number) => ({ x: `${direction * -100}%` }),
    hidden: { x: '100%', transition: { duration: 0 } },
} satisfies Variants;

type SlideVariant = keyof typeof slideVariants;

const AUTOPLAY_INTERVAL_MS = 15_000;

type CarouselState = {
    activeKey: string | undefined;
    leavingKey: string | undefined;
    direction: number;
    isReturning: boolean;
};

const getInitialCarouselState = (activeKey: string | undefined): CarouselState => ({
    activeKey,
    leavingKey: undefined,
    direction: 1,
    isReturning: false,
});

const moveTo = (state: CarouselState, key: string, direction: number): CarouselState => ({
    activeKey: key,
    leavingKey: state.activeKey,
    direction,
    // A slide that is still leaving turns back from where it is instead of jumping off-screen.
    isReturning: key === state.leavingKey,
});

export type CarouselBanner = {
    key: string;
    render: (handlers: { onClose: () => void; onCTAClick: () => void }) => React.ReactNode;
};

type BannerCarouselProps = {
    banners: CarouselBanner[];
    /** Called when the user closes the carousel, with the key of the banner they closed it on. */
    onClose: (key: string) => void;
    onCTAClick: (key: string) => void;
};

export const BannerCarousel = ({ banners, onClose, onCTAClick }: BannerCarouselProps) => {
    const [carouselState, setCarouselState] = useState(() =>
        getInitialCarouselState(banners[0]?.key),
    );
    const [isHovered, setIsHovered] = useState(false);
    const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);

    const activeIndex = banners.findIndex(banner => banner.key === carouselState.activeKey);
    const safeActiveIndex = activeIndex === -1 ? 0 : activeIndex;
    const activeBanner = banners[safeActiveIndex];
    const activeBannerKey = activeBanner?.key;
    const nextBannerKey =
        banners.length > 1 ? banners[(safeActiveIndex + 1) % banners.length]?.key : undefined;
    const isAutoplayPaused = isHovered || isKeyboardFocused;

    useEffect(() => {
        if (!banners.some(banner => banner.key === carouselState.activeKey)) {
            setCarouselState(getInitialCarouselState(banners[0]?.key));
        }
    }, [banners, carouselState.activeKey]);

    // `banners` is not referentially stable, so the timer depends on keys only: an unrelated
    // re-render of the parent must not restart the countdown.
    useEffect(() => {
        if (nextBannerKey === undefined || isAutoplayPaused) return;

        const timeoutId = setTimeout(() => {
            setCarouselState(current => moveTo(current, nextBannerKey, 1));
        }, AUTOPLAY_INTERVAL_MS);

        return () => clearTimeout(timeoutId);
    }, [activeBannerKey, nextBannerKey, isAutoplayPaused]);

    if (!activeBanner) {
        return null;
    }

    const handleSelect = (index: number) => {
        const target = banners[index];

        if (!target || target.key === activeBanner.key) return;

        setCarouselState(current => moveTo(current, target.key, index > safeActiveIndex ? 1 : -1));
    };

    // A mouse click focuses the clicked button too; only keyboard focus holds the slide.
    const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
        setIsKeyboardFocused(event.target.matches(':focus-visible'));
    };

    const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
        const isFocusStayingInside =
            event.relatedTarget instanceof Node &&
            event.currentTarget.contains(event.relatedTarget);

        if (!isFocusStayingInside) {
            setIsKeyboardFocused(false);
        }
    };

    const getSlideVariant = (key: string): SlideVariant => {
        if (key === activeBanner.key) return carouselState.isReturning ? 'returning' : 'entering';
        if (key === carouselState.leavingKey) return 'leaving';

        return 'hidden';
    };

    // Clearing the leaving slide hides it; a slide that stopped leaving early is hidden already.
    const handleSlideAnimationComplete = (key: string, definition: unknown) => {
        if (definition !== 'leaving') return;

        setCarouselState(current =>
            current.leavingKey === key ? { ...current, leavingKey: undefined } : current,
        );
    };

    return (
        <div
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onFocus={handleFocus}
            onBlur={handleBlur}
        >
            <Column alignItems="center" width="100%">
                <Box
                    borderRadius={16}
                    overflow="hidden"
                    width="100%"
                    borderWidth={1}
                    backgroundColor="surfaceFillRaised"
                    borderColor="surfaceBorderSunken"
                >
                    <Grid columns="1fr">
                        {banners.map(banner => {
                            const variant = getSlideVariant(banner.key);

                            return (
                                <Slide
                                    key={banner.key}
                                    custom={carouselState.direction}
                                    variants={slideVariants}
                                    initial={false}
                                    animate={variant}
                                    transition={slideTransition}
                                    style={{
                                        visibility: variant === 'hidden' ? 'hidden' : 'visible',
                                    }}
                                    onAnimationComplete={definition =>
                                        handleSlideAnimationComplete(banner.key, definition)
                                    }
                                    data-testid={`@dashboard/promo-banner/carousel-slide/${banner.key}`}
                                >
                                    {banner.render({
                                        onClose: () => onClose(banner.key),
                                        onCTAClick: () => onCTAClick(banner.key),
                                    })}
                                </Slide>
                            );
                        })}
                    </Grid>
                </Box>
                {banners.length > 1 && (
                    <Row margin={{ top: 10, bottom: 2 }}>
                        <CarouselIndicator
                            count={banners.length}
                            activeIndex={safeActiveIndex}
                            onSelect={handleSelect}
                        />
                    </Row>
                )}
            </Column>
        </div>
    );
};
