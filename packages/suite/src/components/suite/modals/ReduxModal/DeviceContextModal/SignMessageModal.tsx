import styled from 'styled-components';

import { AccountLabel } from '@suite/account';
import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceButtonRequests } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type NetworkSymbol, getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    selectAddressByNetworkAndPath,
    selectDeviceAccounts,
} from '@suite-common/wallet-core';
import { findAccountsByAddress } from '@suite-common/wallet-utils';
import { Card, Column, DotIndicator, H4, Modal, Row } from '@trezor/components';
import TrezorConnect from '@trezor/connect';
import { ConfirmOnDevicePill, TokenIcon } from '@trezor/product-components';

import { ConnectCallSource } from '#src/components/suite/ConnectCallSource';
import { ConnectModalBackdrop } from '#src/components/suite/ConnectModalBackdrop';
import { useSelector } from '#src/hooks/suite/useSelector';

import { getSignMessageReview } from './signMessageReview';

const MessageText = styled.pre`
    font-family: monospace;
    white-space: pre-wrap;
    word-break: break-all;
    margin-left: 32px;
`;

interface SignMessageModalProps {
    device: TrezorDevice;
    message: string;
    requestType?: string;
    coin?: string;
    serializedPath?: string;
}

export const SignMessageModal = ({
    device,
    message,
    requestType,
    coin,
    serializedPath,
}: SignMessageModalProps) => {
    const accounts = useSelector(selectDeviceAccounts);
    const buttonRequestsCount = useSelector(selectDeviceButtonRequests).length;
    const deviceModelInternal = device.features?.internal_model;

    const onCancel = () => {
        TrezorConnect.cancel();
    };

    const { isTypedData, domainText, messageText } = getSignMessageReview({
        requestType,
        message,
    });

    // Connect's coin shortcut (uppercase) <-> Suite's network symbol (lowercase). The network comes
    // from the request, never from a value inside the signed data.
    const networkSymbol = coin?.toLowerCase() as NetworkSymbol;
    const network = getNetwork(networkSymbol ?? 'eth');

    const address = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectAddressByNetworkAndPath(state, network, serializedPath),
    );
    const account =
        network && address
            ? findAccountsByAddress(network.symbol, address, accounts)[0]
            : undefined;

    return (
        <ConnectModalBackdrop onClick={onCancel} canSwitchDevice>
            <ConfirmOnDevicePill
                title={<Translation id="TR_CONFIRM_ON_TREZOR" />}
                deviceModelInternal={deviceModelInternal}
                deviceUnitColor={device?.features?.unit_color}
                successText={<Translation id="TR_CONFIRMED_TX" />}
                onCancel={onCancel}
            />
            <Modal.ModalBase
                width={600}
                heading={
                    isTypedData ? (
                        <Translation id="TR_SIGN_EIP712_TYPED_DATA" />
                    ) : (
                        <Translation id="TR_SIGN_MESSAGE" />
                    )
                }
                description={
                    <Row columnGap={16} rowGap={4} flexWrap="wrap" margin={{ top: 8 }}>
                        {network && (
                            <Row gap={4}>
                                <TokenIcon size={16} networkSymbol={network.symbol} />
                                {account ? (
                                    <AccountLabel
                                        account={account}
                                        showAccountTypeBadge
                                        accountTypeBadgeSize="small"
                                    />
                                ) : (
                                    network.name
                                )}
                            </Row>
                        )}
                        <ConnectCallSource />
                    </Row>
                }
                onCancel={onCancel}
            >
                <Column gap={8}>
                    {address && (
                        <Card
                            header={
                                <Row gap={12}>
                                    <DotIndicator isActive={buttonRequestsCount === 1} />
                                    <H4 margin={{ left: 4 }} typographyStyle="body-sm-strong">
                                        <Translation id="TR_ADDRESS" />
                                    </H4>
                                </Row>
                            }
                            paddingType="small"
                        >
                            <MessageText data-testid="@sign-message-modal/address">
                                {address}
                            </MessageText>
                        </Card>
                    )}
                    {isTypedData && (
                        <Card
                            header={
                                <Row gap={12}>
                                    <DotIndicator isActive={buttonRequestsCount === 2} />
                                    <H4 margin={{ left: 4 }} typographyStyle="body-sm-strong">
                                        <Translation id="TR_DOMAIN" />
                                    </H4>
                                </Row>
                            }
                            paddingType="small"
                        >
                            <MessageText data-testid="@sign-message-modal/domain">
                                {domainText}
                            </MessageText>
                        </Card>
                    )}
                    <Card
                        header={
                            <Row gap={12}>
                                <DotIndicator
                                    isActive={buttonRequestsCount === (isTypedData ? 3 : 2)}
                                />
                                <H4 margin={{ left: 4 }} typographyStyle="body-sm-strong">
                                    <Translation id="TR_MESSAGE" />
                                </H4>
                            </Row>
                        }
                        paddingType="small"
                    >
                        <MessageText data-testid="@sign-message-modal/message">
                            {messageText}
                        </MessageText>
                    </Card>
                </Column>
            </Modal.ModalBase>
        </ConnectModalBackdrop>
    );
};
