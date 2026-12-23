import { Translation, type TranslationKey } from '@suite/intl';
import {
    Banner,
    Column,
    IconCircle,
    type IconComponent,
    Modal,
    Row,
    Text,
    Tooltip,
} from '@trezor/components';
import { CoinsIcon, SlidersIcon, WalletIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { useNetworkIconOptions } from '@trezor/product-components';

type OnboardingPoint = { icon: IconComponent; title: TranslationKey; text: TranslationKey };

const POINTS: OnboardingPoint[] = [
    {
        icon: WalletIcon,
        title: 'TR_EVM_ONBOARDING_ADDRESS_TITLE',
        text: 'TR_EVM_ONBOARDING_ADDRESS_TEXT',
    },
    {
        icon: CoinsIcon,
        title: 'TR_EVM_ONBOARDING_BALANCE_TITLE',
        text: 'TR_EVM_ONBOARDING_BALANCE_TEXT',
    },
    {
        icon: SlidersIcon,
        title: 'TR_EVM_ONBOARDING_NETWORKS_TITLE',
        text: 'TR_EVM_ONBOARDING_NETWORKS_TEXT',
    },
];

type EvmOnboardingModalProps = { networks: NetworkSymbol[]; onClose: () => void };

export const EvmOnboardingModal = ({ networks, onClose }: EvmOnboardingModalProps) => {
    const options = useNetworkIconOptions({ networks, iconSize: 32 });

    return (
        <Modal
            width={480}
            onCancel={onClose}
            heading={<Translation id="TR_EVM_ONBOARDING_TITLE" />}
            bottomContent={
                <Modal.Button onClick={onClose} data-testid="@evm-onboarding/close">
                    <Translation id="TR_GOT_IT" />
                </Modal.Button>
            }
            data-testid="@evm-onboarding"
        >
            <Column gap={24}>
                <Row gap={8} flexWrap="wrap" justifyContent="center">
                    {options.map(({ symbol, name, icon }) => (
                        <Tooltip key={symbol} content={name}>
                            {icon}
                        </Tooltip>
                    ))}
                </Row>
                {POINTS.map(({ icon, title, text }) => (
                    <Row key={title} gap={16} alignItems="flex-start">
                        <IconCircle icon={icon} intent="brand" size={40} />
                        <Column gap={4} flex="1">
                            <Text typographyStyle="body-md-strong">
                                <Translation id={title} />
                            </Text>
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <Translation id={text} />
                            </Text>
                        </Column>
                    </Row>
                ))}
                <Banner intent="info" description={<Translation id="TR_EVM_ONBOARDING_POC" />} />
            </Column>
        </Modal>
    );
};
