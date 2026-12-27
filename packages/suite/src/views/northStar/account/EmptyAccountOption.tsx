import { type ReactNode } from 'react';

import { Column, GhostContainer, Icon, type IconComponent, Row, Text } from '@trezor/components';

type EmptyAccountOptionProps = {
    icon: IconComponent;
    title: ReactNode;
    reason: ReactNode;
    onClick: () => void;
    'data-testid'?: string;
};

/** One way to put something into an empty account: an icon, what it is, and why one would. */
export const EmptyAccountOption = ({
    icon,
    title,
    reason,
    onClick,
    'data-testid': dataTest,
}: EmptyAccountOptionProps) => (
    <GhostContainer
        width="100%"
        borderRadius={12}
        padding={{ vertical: 12, horizontal: 12 }}
        onClick={onClick}
        data-testid={dataTest}
    >
        <Row gap={12}>
            <Icon as={icon} size={24} intent="neutral" priority="secondary" />
            <Column alignItems="flex-start" minWidth={0}>
                <Text typographyStyle="body-md-strong">{title}</Text>
                <Text typographyStyle="body-sm" color="contentSecondary">
                    {reason}
                </Text>
            </Column>
        </Row>
    </GhostContainer>
);
