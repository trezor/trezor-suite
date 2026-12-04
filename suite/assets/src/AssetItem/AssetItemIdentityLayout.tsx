import { type ReactNode } from 'react';

import { useFormatters } from '@suite-common/formatters';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { Column, Row, Text } from '@trezor/components';

export type AssetItemIdentityLayoutProps = {
    icon: ReactNode;
    name: ReactNode;
    networkSymbol: NetworkSymbol;
    badge?: ReactNode;
    'data-testid'?: string;
    isDisabled?: boolean;
};

export const AssetItemIdentityLayout = ({
    icon,
    name,
    networkSymbol,
    badge,
    'data-testid': dataTestId,
    isDisabled,
}: AssetItemIdentityLayoutProps) => {
    const { NetworkNameFormatter } = useFormatters();

    return (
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
                        <NetworkNameFormatter value={networkSymbol} />
                    </Text>
                    {badge}
                </Row>
            </Column>
        </Row>
    );
};
