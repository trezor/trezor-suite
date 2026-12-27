import { type ReactNode, useEffect, useId, useRef } from 'react';

import styled from 'styled-components';

import { useTranslation } from '@suite/intl';
import { IconButton, Row, Text } from '@trezor/components';
import { ArrowLeftIcon, XIcon } from '@trezor/icons';

const Frame = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
`;

// A real heading, so the panel can be found by its title and can take focus when it opens.
const Heading = styled.h2`
    flex: 1;
    min-width: 0;
    margin: 0;
    font: inherit;

    &:focus {
        outline: none;
    }
`;

const Body = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden auto;
    padding: 0 20px 24px;
    gap: 20px;
`;

type SidePanelFrameProps = {
    title: ReactNode;
    children: ReactNode;
    onClose: () => void;
    /** Shown one level deeper, to return to where the user came from. */
    onBack?: () => void;
    /**
     * Moves keyboard focus to the title when the panel appears, so its content is the next thing
     * read and tabbed into. Off for a panel that follows a selection in a list, where focus has
     * to stay on the list for the arrow keys to keep working.
     */
    shouldFocusOnOpen?: boolean;
    'data-testid'?: string;
};

/** The header every side panel shares: an optional Back arrow, the title and Close. */
export const SidePanelFrame = ({
    title,
    children,
    onClose,
    onBack,
    shouldFocusOnOpen = false,
    'data-testid': dataTest,
}: SidePanelFrameProps) => {
    const { translationString } = useTranslation();
    const titleId = useId();
    const headingRef = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        if (shouldFocusOnOpen) {
            headingRef.current?.focus({ preventScroll: true });
        }
    }, [shouldFocusOnOpen]);

    return (
        <Frame role="region" aria-labelledby={titleId} data-testid={dataTest}>
            <Row gap={8} padding={{ top: 16, bottom: 12, left: 20, right: 12 }} alignItems="center">
                {onBack !== undefined && (
                    <IconButton
                        icon={ArrowLeftIcon}
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        aria-label={translationString('TR_NS_BACK')}
                        tooltip={{ content: translationString('TR_NS_BACK') }}
                        onClick={onBack}
                        data-testid="@north-star/side-panel/back"
                    />
                )}
                <Heading id={titleId} tabIndex={-1} ref={headingRef}>
                    <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                        {title}
                    </Text>
                </Heading>
                <IconButton
                    icon={XIcon}
                    size="small"
                    intent="neutral"
                    priority="secondary"
                    aria-label={translationString('TR_NS_CLOSE')}
                    tooltip={{ content: translationString('TR_NS_CLOSE') }}
                    onClick={onClose}
                    data-testid="@north-star/side-panel/close"
                />
            </Row>
            <Body>{children}</Body>
        </Frame>
    );
};
