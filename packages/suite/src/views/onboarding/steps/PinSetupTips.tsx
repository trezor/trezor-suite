import { Translation, type TranslationKey } from '@suite/intl';
import {
    Card,
    Column,
    IconCircle,
    type IconComponent,
    Paragraph,
    Row,
    Text,
} from '@trezor/components';
import { GearSixIcon, ShieldStarIcon, ShuffleSimpleIcon } from '@trezor/icons';

const PIN_SETUP_TIPS = [
    {
        icon: ShieldStarIcon,
        title: 'TR_PIN_SETUP_TIP_STRENGTH',
        description: 'TR_PIN_SETUP_TIP_STRENGTH_DESCRIPTION',
    },
    {
        icon: GearSixIcon,
        title: 'TR_PIN_SETUP_TIP_SETTINGS',
        description: 'TR_PIN_SETUP_TIP_SETTINGS_DESCRIPTION',
    },
    {
        icon: ShuffleSimpleIcon,
        title: 'TR_PIN_SETUP_TIP_KEYPAD',
        description: 'TR_PIN_SETUP_TIP_KEYPAD_DESCRIPTION',
    },
] as const satisfies readonly {
    icon: IconComponent;
    title: TranslationKey;
    description: TranslationKey;
}[];

export const PinSetupTips = () => (
    <Card type="contrast" paddingType="none" maxWidth={600}>
        <Column gap={24} padding={20} hasDivider>
            {PIN_SETUP_TIPS.map(({ icon, title, description }) => (
                <Row key={title} gap={12} alignItems="center">
                    <IconCircle icon={icon} intent="neutral" size={32} />
                    <Column minWidth={0}>
                        <Text typographyStyle="body-md">
                            <Translation id={title} />
                        </Text>
                        <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <Translation id={description} />
                        </Paragraph>
                    </Column>
                </Row>
            ))}
        </Column>
    </Card>
);
