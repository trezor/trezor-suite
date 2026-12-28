import { type ReactNode } from 'react';

import { Row, Text } from '@trezor/components';

type AssetPickerSectionLabelProps = { label: ReactNode };

export function AssetPickerSectionLabel({ label }: AssetPickerSectionLabelProps) {
    return (
        <Row padding={{ horizontal: 8 }}>
            <Text
                typographyStyle="body-sm"
                intent="neutral"
                as="div"
                priority="secondary"
                ellipsisLineCount={1}
            >
                {label}
            </Text>
        </Row>
    );
}
