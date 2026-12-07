import { type ReactNode } from 'react';

import { Column, Row, Text } from '@trezor/components';

type AssetItemIdentityLayoutProps = {
    icon: ReactNode;
    primaryContent: ReactNode;
    secondaryContent?: ReactNode;
    badge?: ReactNode;
    'data-testid'?: string;
    isDisabled?: boolean;
};

export const AssetItemIdentityLayout = ({
    icon,
    primaryContent,
    secondaryContent,
    badge,
    'data-testid': dataTestId,
    isDisabled,
}: AssetItemIdentityLayoutProps) => (
    <Row gap={12} overflow="hidden" flex="1" minWidth={0}>
        {icon}
        <Column alignItems="flex-start" overflow="hidden" minWidth={0}>
            <Text
                as="div"
                typographyStyle="body-md"
                intent="neutral"
                ellipsisLineCount={1}
                maxWidth="100%"
                isDisabled={isDisabled}
                data-testid={dataTestId}
            >
                {primaryContent}
            </Text>
            {(secondaryContent != null || badge != null) && (
                <Row gap={8} maxWidth="100%">
                    {secondaryContent != null && (
                        <Text
                            as="div"
                            typographyStyle="body-sm"
                            intent="neutral"
                            priority="secondary"
                            ellipsisLineCount={1}
                            maxWidth="100%"
                            isDisabled={isDisabled}
                        >
                            {secondaryContent}
                        </Text>
                    )}
                    {badge}
                </Row>
            )}
        </Column>
    </Row>
);
