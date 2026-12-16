import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, type TranslationKey } from '@suite/intl';
import { Row, Text, Tooltip } from '@trezor/components';

type TronResourceModalBreakdownRowProps = {
    label: TranslationKey;
    value: number;
    tooltip?: TranslationKey;
};

export const TronResourceModalBreakdownRow = ({
    label,
    value,
    tooltip,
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
                <HiddenPlaceholder value={value} />
            </Text>
        </Row>
    );
};
