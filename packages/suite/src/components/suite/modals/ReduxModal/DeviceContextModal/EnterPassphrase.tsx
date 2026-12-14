import { useState } from 'react';

import { LearnMoreButton } from '@suite/external-links';
import { Translation, type TranslationKey } from '@suite/intl';
import {
    getPassphraseMaxLength,
    selectDeviceModel,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { selectDiscoveryByDevicePath } from '@suite-common/wallet-core';
import { Card, Collapsible, Column, H3, H4, Icon, Paragraph, Row, Text } from '@trezor/components';
import { HashIcon, LightbulbIcon, PasswordIcon, WarningIcon } from '@trezor/icons';
import { HELP_CENTER_PASSPHRASE_URL } from '@trezor/urls';
import { getNonAsciiChars } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { CardWithDevice } from '#src/views/suite/SwitchDevice/CardWithDevice';
import { SwitchDeviceModal } from '#src/views/suite/SwitchDevice/SwitchDeviceModal';

import { PassphraseInputCard } from './PassphraseInputCard';

type EnterPassphraseProps = {
    offerPassphraseOnDevice: boolean;
    device: TrezorDevice;
    submitting?: boolean;
    isExistingWallet?: boolean;
    onBack: () => void;
    onCancel: () => void;
    onSubmit: (value: string, passphraseOnDevice?: boolean) => void;
};

export const EnterPassphrase = ({
    device,
    offerPassphraseOnDevice,
    isExistingWallet = false,
    submitting,
    onBack,
    onCancel,
    onSubmit,
}: EnterPassphraseProps) => {
    const [value, setValue] = useState('');
    // TODO(device-key): Use the `device` prop, which the rest of this modal uses; the passphrase
    // flow can run on a device other than the selected one.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModel = useSelector(state => selectDeviceModel(state, selectedDeviceKey));
    const discovery = useSelector(state => selectDiscoveryByDevicePath(state, device.path));
    const isUsingNonAsciiCharacters = getNonAsciiChars(value) !== null;

    // Scoped add-wallet flow: REQUEST_PASSPHRASE is kept out of the global modal, so the device is
    // ready for the passphrase once the discovery stores the request.
    const isDeviceLoading = !discovery?.passphraseRequestId;

    return (
        <SwitchDeviceModal onCancel={onCancel}>
            <CardWithDevice onCancel={onCancel} device={device} onBackButtonClick={onBack}>
                <Column gap={24}>
                    <Column gap={16} padding={{ horizontal: 8 }}>
                        <H3>
                            {isExistingWallet ? (
                                <Translation id="TR_PASSPHRASE_OPEN_USED_HEADING" />
                            ) : (
                                <Translation id="TR_PASSPHRASE_CREATE_NEW_HEADING" />
                            )}
                        </H3>
                        <Column gap={12}>
                            {isExistingWallet ? (
                                <Row gap={12}>
                                    <Icon as={WarningIcon} size={16} />
                                    <Paragraph
                                        intent="neutral"
                                        priority="secondary"
                                        typographyStyle="body-sm"
                                    >
                                        <Translation id="TR_PASSPHRASE_DESCRIPTION_ITEM3" />
                                    </Paragraph>
                                </Row>
                            ) : (
                                <Row gap={12}>
                                    <Icon as={PasswordIcon} size={16} />
                                    <Paragraph
                                        intent="neutral"
                                        priority="secondary"
                                        typographyStyle="body-sm"
                                    >
                                        <Translation id="TR_PASSPHRASE_DESCRIPTION_ITEM2" />
                                    </Paragraph>
                                </Row>
                            )}
                            <Collapsible
                                gap={12}
                                isOpen={isUsingNonAsciiCharacters ? true : undefined}
                            >
                                <Collapsible.Toggle>
                                    <Row gap={12}>
                                        <Icon as={HashIcon} size={16} />
                                        <Paragraph
                                            intent="neutral"
                                            priority="secondary"
                                            typographyStyle="body-sm"
                                            flex="1"
                                        >
                                            <Translation
                                                id="TR_PASSPHRASE_NON_ASCII_CHARS"
                                                values={{
                                                    code: text => (
                                                        <Text isHighlighted isMonospaced>
                                                            {text}
                                                        </Text>
                                                    ),
                                                }}
                                            />
                                        </Paragraph>
                                        <Collapsible.ToggleIcon size={16} />
                                    </Row>
                                </Collapsible.Toggle>
                                <Collapsible.Content>
                                    <Card
                                        type="contrast"
                                        paddingType="tiny"
                                        footer={
                                            <Row gap={12} justifyContent="space-between">
                                                <Paragraph
                                                    typographyStyle="body-xs"
                                                    intent="neutral"
                                                    priority="secondary"
                                                >
                                                    <Translation id="TR_PASSPHRASE_NON_ASCII_CHARS_WARNING" />
                                                </Paragraph>
                                                <LearnMoreButton
                                                    url={HELP_CENTER_PASSPHRASE_URL}
                                                    target="_blank"
                                                >
                                                    <Translation id="TR_LEARN" />
                                                </LearnMoreButton>
                                            </Row>
                                        }
                                    >
                                        <Text isMonospaced typographyStyle="body-sm">
                                            {
                                                '! " # $ % & \\ \' ( ) * +  - . / : ; < = > ? @ [  ] ^ _ ` { | } ~'
                                            }
                                        </Text>
                                    </Card>
                                </Collapsible.Content>
                            </Collapsible>
                            {!isExistingWallet && (
                                <Collapsible gap={12}>
                                    <Collapsible.Toggle>
                                        <Row gap={12}>
                                            <Icon as={LightbulbIcon} size={16} />
                                            <Paragraph
                                                intent="neutral"
                                                priority="secondary"
                                                typographyStyle="body-sm"
                                                flex="1"
                                            >
                                                <Translation id="TR_PASSPHRASE_EXAMPLES" />
                                            </Paragraph>
                                            <Collapsible.ToggleIcon size={16} />
                                        </Row>
                                    </Collapsible.Toggle>
                                    <Collapsible.Content>
                                        <Column gap={12}>
                                            {[1, 2, 3].map(item => (
                                                <Card type="contrast" paddingType="tiny" key={item}>
                                                    <H4
                                                        typographyStyle="body-sm-strong"
                                                        intent="brand"
                                                    >
                                                        <Translation
                                                            id={
                                                                `TR_PASSPHRASE_EXAMPLES_ITEM${item}_HEADING` as TranslationKey
                                                            }
                                                        />
                                                    </H4>
                                                    <Text isMonospaced typographyStyle="body-sm">
                                                        <Translation
                                                            id={
                                                                `TR_PASSPHRASE_EXAMPLES_ITEM${item}_DESCRIPTION` as TranslationKey
                                                            }
                                                        />
                                                    </Text>
                                                </Card>
                                            ))}
                                        </Column>
                                    </Collapsible.Content>
                                </Collapsible>
                            )}
                        </Column>
                    </Column>
                    <PassphraseInputCard
                        isDeviceLoading={isDeviceLoading}
                        deviceModel={deviceModel ?? undefined}
                        isLoading={submitting}
                        onSubmit={onSubmit}
                        offerPassphraseOnDevice={offerPassphraseOnDevice}
                        passphraseMaxLength={getPassphraseMaxLength(device)}
                        allowNonAsciiCharacters={isExistingWallet}
                        value={value}
                        setValue={setValue}
                    />
                </Column>
            </CardWithDevice>
        </SwitchDeviceModal>
    );
};
