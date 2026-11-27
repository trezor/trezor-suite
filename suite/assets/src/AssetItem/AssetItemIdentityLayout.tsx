import { type ReactNode } from 'react';

import { Column, Row, Text } from '@trezor/components';

type AssetItemIdentityLayoutProps = {
    icon: ReactNode;
    name: ReactNode;
    networkName: ReactNode;
    badge?: ReactNode;
    'data-testid'?: string;
    isDisabled?: boolean;
};

export const AssetItemIdentityLayout = ({
    icon,
    name,
    networkName,
    badge,
    'data-testid': dataTestId,
    isDisabled,
}: AssetItemIdentityLayoutProps) => (
    <Row gap={12} overflow="hidden" flex="1" minWidth={0}>
        {icon}
        <Column alignItems="flex-start" overflow="hidden" minWidth={0}>
            <Text
                typographyStyle="body-md"
                intent="neutral"
                ellipsisLineCount={1}
                maxWidth="100%"
                isDisabled={isDisabled}
                data-testid={dataTestId}
            >
                {name}
            </Text>
            <Row gap={8} maxWidth="100%">
                <Text
                    typographyStyle="body-sm"
                    intent="neutral"
                    priority="secondary"
                    ellipsisLineCount={1}
                    maxWidth="100%"
                    isDisabled={isDisabled}
                >
                    {networkName}
                </Text>
                {badge}
            </Row>
        </Column>
    </Row>
);
