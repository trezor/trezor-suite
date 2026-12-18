import { type ReactNode } from 'react';

import { type FrameProps, GhostContainer, Row } from '@trezor/components';

import { ASSET_ITEM_HEIGHT } from './assetItemConstants';

export type AssetItemLayoutProps = Pick<FrameProps, 'borderRadius' | 'padding'> & {
    children: ReactNode;
    isDisabled?: boolean;
    onClick: () => void;
    'data-testid'?: string;
};

export const AssetItemLayout = ({
    children,
    isDisabled = false,
    borderRadius = 10,
    padding = { top: 12, right: 12, bottom: 12, left: 8 },
    onClick,
    'data-testid': dataTestId,
}: AssetItemLayoutProps) => (
    <GhostContainer
        width="100%"
        height={ASSET_ITEM_HEIGHT}
        borderRadius={borderRadius}
        padding={padding}
        isDisabled={isDisabled}
        data-testid={dataTestId}
        onClick={event => {
            event.stopPropagation();
            onClick();
        }}
    >
        <Row justifyContent="space-between" gap={12} height="100%">
            {children}
        </Row>
    </GhostContainer>
);
