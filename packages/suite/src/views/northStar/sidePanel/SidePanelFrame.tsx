import { type ReactNode } from 'react';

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
    'data-testid'?: string;
};

/** The header every side panel shares: an optional Back arrow, the title and Close. */
export const SidePanelFrame = ({
    title,
    children,
    onClose,
    onBack,
    'data-testid': dataTest,
}: SidePanelFrameProps) => {
    const { translationString } = useTranslation();

    return (
        <Frame data-testid={dataTest}>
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
                <Text typographyStyle="body-md-strong" flex="1" minWidth={0} ellipsisLineCount={1}>
                    {title}
                </Text>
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
