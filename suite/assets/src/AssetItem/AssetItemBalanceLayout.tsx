import { type ReactNode } from 'react';

import {
    Column,
    type FrameProps,
    Row,
    TOOLTIP_DELAY_LONG,
    Text,
    TruncateWithTooltip,
} from '@trezor/components';

export type AssetItemBalanceLayoutProps = Pick<FrameProps, 'width' | 'maxWidth'> & {
    fiatContent?: ReactNode;
    /** Shown right before the fiat value, e.g. a warning icon. */
    fiatAdornment?: ReactNode;
    cryptoContent?: ReactNode;
    isDisabled?: boolean;
    fiatAmountTestId?: string;
    cryptoAmountTestId?: string;
};

export const AssetItemBalanceLayout = ({
    fiatContent,
    fiatAdornment,
    cryptoContent,
    isDisabled,
    fiatAmountTestId,
    cryptoAmountTestId,
    width,
    maxWidth,
}: AssetItemBalanceLayoutProps) => (
    <Column alignItems="flex-end" minWidth={0} overflow="hidden" width={width} maxWidth={maxWidth}>
        {fiatContent && (
            <Row gap={4} alignItems="center" justifyContent="flex-end" minWidth={0} maxWidth="100%">
                {fiatAdornment}
                <Text
                    data-testid={fiatAmountTestId}
                    typographyStyle="body-md"
                    intent="neutral"
                    isDisabled={isDisabled}
                    ellipsisLineCount={1}
                    minWidth={0}
                >
                    <TruncateWithTooltip delayShow={TOOLTIP_DELAY_LONG}>
                        {fiatContent}
                    </TruncateWithTooltip>
                </Text>
            </Row>
        )}
        {cryptoContent && (
            <Text
                data-testid={cryptoAmountTestId}
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
                isDisabled={isDisabled}
                ellipsisLineCount={1}
                maxWidth="100%"
            >
                <TruncateWithTooltip delayShow={TOOLTIP_DELAY_LONG}>
                    {cryptoContent}
                </TruncateWithTooltip>
            </Text>
        )}
    </Column>
);
