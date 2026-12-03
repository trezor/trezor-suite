import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, type TranslationKey } from '@suite/intl';
import { Row, Text, Tooltip } from '@trezor/components';

export type TronResourceModalBreakdownRowProps = {
    label: TranslationKey;
    value: number;
    tooltip?: TranslationKey;
    isDeduction?: boolean;
};

export const TronResourceModalBreakdownRow = ({
    label,
    value,
    tooltip,
    isDeduction,
}: TronResourceModalBreakdownRowProps) => {
    const labelText = (
        <Text typographyStyle="body-md" intent="neutral" priority="secondary">
            <Translation id={label} />
        </Text>
    );

    return (
        <Row justifyContent="space-between">
            {tooltip ? (
                <Tooltip hasIcon content={<Translation id={tooltip} />}>
                    {labelText}
                </Tooltip>
            ) : (
                labelText
            )}
            <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                {isDeduction && value > 0 ? '-' : null}
                <HiddenPlaceholder value={value} />
            </Text>
        </Row>
    );
};
