import { Translation } from '@suite/intl';
import { Card, Column, IconCircle, Paragraph, Row, Text } from '@trezor/components';
import { CheckIcon, ClockIcon, ProhibitIcon } from '@trezor/icons';

const FIRMWARE_WARNINGS = [
    { icon: ClockIcon, message: 'TR_FIRMWARE_INSTALL_TIME' },
    { icon: ProhibitIcon, message: 'TR_FIRMWARE_INSTALL_KEEP_OPEN' },
    { icon: CheckIcon, message: 'TR_FIRMWARE_INSTALL_WAIT' },
] as const;

export const FirmwareWarningsList = () => (
    <Card type="contrast">
        <Column gap={24} hasDivider>
            {FIRMWARE_WARNINGS.map(({ icon, message }) => (
                <Row key={message} gap={12} alignItems="center">
                    <IconCircle icon={icon} intent="neutral" size={32} />
                    <Paragraph>
                        <Translation
                            id={message}
                            values={{
                                highlight: chunks => (
                                    <Text typographyStyle="body-md-strong">{chunks}</Text>
                                ),
                            }}
                        />
                    </Paragraph>
                </Row>
            ))}
        </Column>
    </Card>
);
