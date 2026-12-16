import { type ReactNode } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { Row, Text, Tooltip } from '@trezor/components';

type TronResourceModalBreakdownRowProps = {
    label: TranslationKey;
    children: ReactNode;
    tooltip?: TranslationKey;
};

export const TronResourceModalBreakdownRow = ({
    label,
    children,
    tooltip,
}: TronResourceModalBreakdownRowProps) => {
    const labelText = (
        <Text typographyStyle="body-md" intent="neutral" priority="secondary">
            <Translation id={label} />
        </Text>
    );

    return (
        <Row justifyContent="space-between" gap={12}>
            {tooltip ? (
                <Tooltip hasIcon content={<Translation id={tooltip} />}>
                    {labelText}
                </Tooltip>
            ) : (
                labelText
            )}
            <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                {children}
            </Text>
        </Row>
    );
};
