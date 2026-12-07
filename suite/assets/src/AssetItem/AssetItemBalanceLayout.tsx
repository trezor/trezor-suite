import { type ReactNode } from 'react';

import {
    Column,
    type FrameProps,
    TOOLTIP_DELAY_LONG,
    Text,
    TruncateWithTooltip,
} from '@trezor/components';

export type AssetItemBalanceLayoutProps = Pick<FrameProps, 'width' | 'maxWidth'> & {
    primaryContent: ReactNode;
    secondaryContent?: ReactNode;
    isDisabled?: boolean;
    primaryTestId?: string;
    secondaryTestId?: string;
};

export const AssetItemBalanceLayout = ({
    primaryContent,
    secondaryContent,
    isDisabled,
    primaryTestId,
    secondaryTestId,
    width,
    maxWidth,
}: AssetItemBalanceLayoutProps) => (
    <Column alignItems="flex-end" minWidth={0} overflow="hidden" width={width} maxWidth={maxWidth}>
        <Text
            data-testid={primaryTestId}
            typographyStyle="body-md"
            intent="neutral"
            isDisabled={isDisabled}
            ellipsisLineCount={1}
            maxWidth="100%"
        >
            <TruncateWithTooltip delayShow={TOOLTIP_DELAY_LONG}>
                {primaryContent}
            </TruncateWithTooltip>
        </Text>
        {secondaryContent != null && (
            <Text
                data-testid={secondaryTestId}
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
                isDisabled={isDisabled}
                ellipsisLineCount={1}
                maxWidth="100%"
            >
                <TruncateWithTooltip delayShow={TOOLTIP_DELAY_LONG}>
                    {secondaryContent}
                </TruncateWithTooltip>
            </Text>
        )}
    </Column>
);
