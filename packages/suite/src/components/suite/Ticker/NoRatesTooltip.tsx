import { Translation, type TranslationKey } from '@suite/intl';
import { Icon, Row, Text, Tooltip } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

interface NoRatesTooltipProps {
    customText?: TranslationKey;
    customTooltip?: TranslationKey;
}

export const NoRatesTooltip = ({ customText, customTooltip }: NoRatesTooltipProps) => (
    <Tooltip
        content={<Translation id={customTooltip || 'TR_EXCHANGE_RATE_NOT_AVAILABLE_TOOLTIP'} />}
        maxWidth={250}
    >
        <Row gap={4}>
            <Text typographyStyle="body-sm" color="contentTertiary">
                <Translation id={customText || 'TR_FIAT_RATES_NOT_AVAILABLE'} />
            </Text>
            <Icon size={16} as={WarningIcon} color="contentTertiary" />
        </Row>
    </Tooltip>
);
