import styled from 'styled-components';

import { AccountLabel } from '@suite/account';
import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceButtonRequestsByPath } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { getNetworkByEvmChainId, getNetworkOptional } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    selectAccountsByDeviceStateAndNetworkSymbol,
} from '@suite-common/wallet-core';
import { findAccountAddressByPath } from '@suite-common/wallet-utils';
import { Card, Column, DotIndicator, H4, Modal, Row } from '@trezor/components';
import TrezorConnect from '@trezor/connect';
import { type EthereumSignTypedDataTypes, type UiRequestButtonData } from '@trezor/connect-common';
import { formatTypedData } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { ConfirmOnDevicePill, TokenIcon } from '@trezor/product-components';

import { ConnectCallSource } from '#src/components/suite/ConnectCallSource';
import { ConnectModalBackdrop } from '#src/components/suite/ConnectModalBackdrop';
import { useSelector } from '#src/hooks/suite/useSelector';

const MessageText = styled.pre<{ $isTypedData?: boolean }>`
    font-family: monospace;
    white-space: pre-wrap;
    word-break: break-all;
    margin-left: 32px;

    /* Indents wrapped lines. */
    text-indent: ${({ $isTypedData }) => $isTypedData && '11ch hanging each-line'};
`;

interface SignMessageModalProps {
    device: TrezorDevice;
    message: string;
    requestType: Extract<UiRequestButtonData, { type: 'message' }>['requestType'];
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
    const buttonRequestsCount = useSelector(state =>
        selectDeviceButtonRequestsByPath(state, device.path),
    ).length;
    const deviceModelInternal = device.features?.internal_model;

    const onCancel = () => {
        TrezorConnect.cancel();
    };

    // Connect sends typed data as JSON it serialized after validating it, so it always parses.
    const typedData:
        | {
              types: EthereumSignTypedDataTypes;
              primaryType: string;
              domain: { chainId?: unknown };
              message: unknown;
          }
        | undefined = requestType === 'ethereumSignTypedData' ? JSON.parse(message) : undefined;

    // With EIP712Domain as the primary type the device signs the domain alone.
    const signedMessage =
        typedData?.primaryType === 'EIP712Domain' ? undefined : typedData?.message;

    // Connect's coin shortcut (uppercase) <-> Suite's network symbol (lowercase).
    const networkSymbol = coin?.toLowerCase() as NetworkSymbol;
    const coinNetwork = getNetworkOptional(networkSymbol ?? 'eth');
    // Connect resolves the coin from the path only, which Base and OP share with Ethereum, so typed
    // data takes its network from the chain id it signs. The device neither signs nor shows a domain
    // value that EIP712Domain does not declare. A chain id Suite does not know shows no network
    // rather than the coin, because the signature is bound to that chain.
    const signedChainId = typedData?.types.EIP712Domain.some(({ name }) => name === 'chainId')
        ? typedData.domain.chainId
        : undefined;
    const network =
        signedChainId === undefined ? coinNetwork : getNetworkByEvmChainId(Number(signedChainId));

    // The accounts of the wallet which signs. The path derives the same address on every EVM chain,
    // so it is found for an unknown chain too.
    const accounts = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectAccountsByDeviceStateAndNetworkSymbol(
            state,
            device.state?.staticSessionId,
            (network ?? coinNetwork)?.symbol,
        ),
    );
    const accountAddress = findAccountAddressByPath(serializedPath, accounts);
    const address = accountAddress?.address;
    const account = network ? accountAddress?.account : undefined;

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
                    typedData ? (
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
                    {typedData && (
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
                            <MessageText $isTypedData data-testid="@sign-message-modal/domain">
                                {formatTypedData(typedData.types, 'EIP712Domain', typedData.domain)}
                            </MessageText>
                        </Card>
                    )}
                    <Card
                        header={
                            <Row gap={12}>
                                <DotIndicator
                                    isActive={buttonRequestsCount === (typedData ? 3 : 2)}
                                />
                                <H4 margin={{ left: 4 }} typographyStyle="body-sm-strong">
                                    <Translation id="TR_MESSAGE" />
                                </H4>
                            </Row>
                        }
                        paddingType="small"
                    >
                        <MessageText
                            $isTypedData={!!typedData}
                            data-testid="@sign-message-modal/message"
                        >
                            {typedData
                                ? formatTypedData(
                                      typedData.types,
                                      typedData.primaryType,
                                      signedMessage,
                                  )
                                : message}
                        </MessageText>
                    </Card>
                </Column>
            </Modal.ModalBase>
        </ConnectModalBackdrop>
    );
};
