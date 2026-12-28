import { type ReactNode } from 'react';

import { Box, Card, Column } from '@trezor/components';

import { GROUP_CARD_PADDING } from './assetPickerItemHeights';

type AssetPickerGroupsCardProps = {
    height: number;
    children: ReactNode;
};

export function AssetPickerGroupsCard({ height, children }: AssetPickerGroupsCardProps) {
    return (
        <Box padding={GROUP_CARD_PADDING} height={height}>
            <Card type="flat" paddingType="none">
                <Column gap={0} hasDivider>
                    {children}
                </Column>
            </Card>
        </Box>
    );
}
