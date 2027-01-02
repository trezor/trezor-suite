import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Address, AddressLabeling, copyToClipboardWithToast } from '@suite/address';
import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { type ReceiveRootState, selectCurrentFreshAddress } from '@suite-common/receive';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { isUtxoBased, isWatchOnlyAccount } from '@suite-common/wallet-utils';
import { Box, Button, Column, Grid, Row, Text, Tooltip, useMediaQuery } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CopyIcon, ShareNetworkIcon, ShieldCheckIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { belowBreakpoint, breakpoints } from '@trezor/theme';

import { CoinQrCode } from './CoinQrCode';
import { type ReceiveAddressItem } from './address/buildReceiveAddressItems';
import { canShareAddress, shareAddress } from './sharing/share';

const QR_CODE_SIZE = 200;
const COMPACT_QR_CODE_SIZE = 148;

type AddressCardDetailProps = {
    item: ReceiveAddressItem;
    accountKey: AccountKey;
    disabled: boolean;
    isReceiveDisabled: boolean;
    receiveDisabledReason: ReactNode;
    isVerifyLoading: boolean;
    isVerifyDisabled: boolean;
    onCopied: (path: string) => void;
    onVerify: (path: string) => void;
};

export const AddressCardDetail = ({
    item,
    accountKey,
    disabled,
    isReceiveDisabled,
    receiveDisabledReason,
    isVerifyLoading,
    isVerifyDisabled,
    onCopied,
    onVerify,
}: AddressCardDetailProps) => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const currentFreshAddress = useSelector((state: ReceiveRootState) =>
        selectCurrentFreshAddress(state, accountKey),
    );
    const isBelowTablet = useMediaQuery(belowBreakpoint(breakpoints.tablet));
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const handleCopy = () => {
        dispatch(copyToClipboardWithToast(item.address));
        analytics.report({
            type: events.receiveCopyAddressEvent.name,
            payload: { isFreshAddress: currentFreshAddress?.path === item.path },
        });
        onCopied(item.path);
    };

    const handleShare = () => {
        shareAddress(item.address);
        analytics.report({ type: events.receiveShareAddressEvent.name });
    };

    if (!account) {
        return null;
    }

    const isUtxo = isUtxoBased(account);
    const hasLabel = !!item.label;
    const qrCodeSize = isBelowTablet ? COMPACT_QR_CODE_SIZE : QR_CODE_SIZE;

    return (
        <Box padding={24}>
            <Grid
                columns={isBelowTablet ? '1fr' : 'minmax(0, 1fr) auto'}
                gap={24}
                alignItems="stretch"
            >
                <Column
                    gap={32}
                    alignItems="flex-start"
                    justifyContent="space-between"
                    minWidth={0}
                >
                    <Column gap={isUtxo ? 8 : 16} alignItems="flex-start" minWidth={0}>
                        {isUtxo ? (
                            item.pathIndex !== undefined && (
                                <Text
                                    typographyStyle="body-md"
                                    intent="neutral"
                                    priority="secondary"
                                >
                                    <Translation id="RECEIVE_TABLE_ADDRESS" /> #{item.pathIndex}
                                </Text>
                            )
                        ) : (
                            <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                                <Translation id="RECEIVE_ADDRESS_TITLE" />
                            </Text>
                        )}
                        <Column gap={8} alignItems="flex-start" minWidth={0}>
                            <AddressLabeling
                                accountDescriptor={account.descriptor}
                                networkSymbol={account.symbol}
                                deviceStaticSessionId={account.deviceState}
                                address={item.address}
                                label={item.label}
                                typographyStyle={hasLabel ? 'headline-sm' : 'headline-md'}
                                isAddressTruncated={isReceiveDisabled}
                                isDisplayValueMultiline
                                addressDataTestId={hasLabel ? undefined : '@wallet/receive/address'}
                            />
                            {hasLabel && (
                                <Address
                                    value={item.address}
                                    isTruncated={isReceiveDisabled}
                                    typographyStyle="headline-sm"
                                    data-testid="@wallet/receive/address"
                                />
                            )}
                        </Column>
                    </Column>
                    <Row gap={12} flexWrap="wrap" width="100%">
                        <Tooltip content={receiveDisabledReason} isActive={isReceiveDisabled}>
                            <Button
                                size="large"
                                iconLeft={CopyIcon}
                                isDisabled={isReceiveDisabled}
                                data-testid="@wallet/receive/copy-address-button"
                                onClick={handleCopy}
                            >
                                <Translation id="TR_COPY_TO_CLIPBOARD" />
                            </Button>
                        </Tooltip>
                        {canShareAddress() && (
                            <Tooltip content={receiveDisabledReason} isActive={isReceiveDisabled}>
                                <Button
                                    size="large"
                                    intent="neutral"
                                    priority="secondary"
                                    iconLeft={ShareNetworkIcon}
                                    isDisabled={isReceiveDisabled}
                                    data-testid="@wallet/receive/share-address-button"
                                    onClick={handleShare}
                                >
                                    <Translation id="RECEIVE_SHARE" />
                                </Button>
                            </Tooltip>
                        )}
                        {!isWatchOnlyAccount(account) && (
                            <Tooltip content={receiveDisabledReason} isActive={isReceiveDisabled}>
                                <Button
                                    size="large"
                                    intent="neutral"
                                    priority="secondary"
                                    iconLeft={ShieldCheckIcon}
                                    isDisabled={disabled || isReceiveDisabled || isVerifyDisabled}
                                    isLoading={isVerifyLoading}
                                    data-testid="@wallet/receive/verify-address-button"
                                    onClick={() => onVerify(item.path)}
                                >
                                    <Translation id="TR_VERIFY" />
                                </Button>
                            </Tooltip>
                        )}
                    </Row>
                </Column>
                <Box aspectRatio="1" width={qrCodeSize} maxWidth="100%">
                    {!isReceiveDisabled && (
                        <CoinQrCode value={item.address} symbol={account.symbol} />
                    )}
                </Box>
            </Grid>
        </Box>
    );
};
