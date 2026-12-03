import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, type TranslationKey } from '@suite/intl';
import { Box, ProgressBar, Row, Text, TextButton, Tooltip } from '@trezor/components';

type TronResourcesCardRowProps = {
    label: TranslationKey;
    tooltip: TranslationKey;
    available: number;
    total: number;
    onClick: () => void;
    'data-testid'?: string;
};

export const TronResourcesCardRow = ({
    label,
    tooltip,
    available,
    total,
    onClick,
    'data-testid': dataTestId,
}: TronResourcesCardRowProps) => (
    <Row justifyContent="space-between" alignItems="center">
        <Tooltip hasIcon content={<Translation id={tooltip} />}>
            <Text typographyStyle="body-sm">
                <Translation id={label} />
            </Text>
        </Tooltip>

        <Row gap={12} alignItems="center">
            <TextButton
                size="small"
                intent="neutral"
                priority="primary"
                isUnderlined
                onClick={onClick}
                data-testid={dataTestId}
            >
                <HiddenPlaceholder value={`${available}/${total}`} />
            </TextButton>

            <Box width={120}>
                <ProgressBar value={available} max={Math.max(total, 1)} />
            </Box>
        </Row>
    </Row>
);
