import { type ReactNode } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button, Column, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import {
    selectProtocolSendFormNetworkSymbol,
    selectProtocolSendFormScheme,
} from '#src/selectors/suite/protocolSelectors';

interface AssetsListEmptyProps {
    deviceKey: DeviceKey | undefined;
    heading: TranslationKey;
    description?: TranslationKey;
    isEmpty: boolean;
    children: ReactNode;
    height?: string | number;
}

export const AssetsListEmpty = ({
    deviceKey,
    heading,
    description,
    isEmpty,
    children,
    height,
}: AssetsListEmptyProps) => {
    const { NetworkNameFormatter } = useFormatters();
    const { dispatch } = useServices(injectDispatch);
    const protocolScheme = useSelector(selectProtocolSendFormScheme);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDiscoveryRunning = useSelector(state => selectHasRunningDiscovery(state, deviceKey));

    const protocolSymbol = useSelector(selectProtocolSendFormNetworkSymbol);
    const network = protocolSymbol ? <NetworkNameFormatter value={protocolSymbol} /> : undefined;

    const openActivateNetworkModal = () => {
        if (!protocolSymbol || !device) return;

        dispatch(openModal({ type: 'add-account', symbol: protocolSymbol, device }));
    };

    if (!isEmpty) {
        return <>{children}</>;
    }

    if (isEmpty && protocolScheme) {
        return (
            <Column
                alignItems="center"
                justifyContent="center"
                height="auto"
                margin={{ vertical: 32 }}
            >
                <Paragraph typographyStyle="body-md">
                    <Translation
                        id="TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_TITLE"
                        values={{ network }}
                    />
                </Paragraph>
                <Paragraph
                    textWrap="balance"
                    typographyStyle="body-sm"
                    intent="neutral"
                    priority="secondary"
                    align="center"
                    maxWidth={320}
                >
                    <Translation id="TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_DESC" />
                </Paragraph>
                <Button
                    onClick={openActivateNetworkModal}
                    margin={{ top: 32 }}
                    isLoading={isDiscoveryRunning}
                    intent="neutral"
                    priority="secondary"
                >
                    <Translation id="TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_CTA" values={{ network }} />
                </Button>
            </Column>
        );
    }

    return (
        <Column
            alignItems="center"
            justifyContent="center"
            gap={4}
            margin={{ vertical: 32 }}
            height={height}
        >
            <Paragraph typographyStyle="body-md">
                <Translation id={heading} />
            </Paragraph>
            {description && (
                <Paragraph
                    textWrap="balance"
                    align="center"
                    maxWidth={320}
                    intent="neutral"
                    priority="secondary"
                    typographyStyle="body-sm"
                >
                    <Translation id={description} />
                </Paragraph>
            )}
        </Column>
    );
};
