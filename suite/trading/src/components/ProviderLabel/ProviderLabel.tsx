import { Translation } from '@suite/intl';
import { Image, Row } from '@trezor/components';
import { type SpacingValue } from '@trezor/theme';

export type ProviderLabelValues = {
    name: string | undefined;
    logoUrl: string | undefined;
};

type ProviderLabelProps = ProviderLabelValues & {
    iconSize?: number;
    gap?: SpacingValue;
};

export const ProviderLabel = ({ name, logoUrl, iconSize = 24, gap = 12 }: ProviderLabelProps) => (
    <Row gap={gap}>
        <Row width={iconSize} flex="none" justifyContent="center">
            {!!logoUrl && <Image imageSrc={logoUrl} alt="" maxHeight={iconSize} borderRadius={4} />}
        </Row>
        <span data-testid="@trading/offers/quote/provider">
            {name ?? <Translation id="TR_TRADING_UNKNOWN_PROVIDER" />}
        </span>
    </Row>
);
