import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import styled, { css } from 'styled-components';

import { AddressLabeling, copyToClipboardWithToast } from '@suite/address';
import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { type SelectIsLabelActionEnabledState, selectIsLabelActionEnabled } from '@suite/labeling';
import { type ReceiveRootState, selectCurrentFreshAddress } from '@suite-common/receive';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { isWatchOnlyAccount } from '@suite-common/wallet-utils';
import { IconButton, Row, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CopyIcon, ShareNetworkIcon, ShieldCheckIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { belowBreakpoint, breakpoints } from '@trezor/theme';

import { type ReceiveAddressItem } from './address/buildReceiveAddressItems';
import { type ReceiveAmountComponent } from './receive';
import { canShareAddress, shareAddress } from './sharing/share';

// Labeling reserves room next to the address for its edit button, but only while the label action
// is enabled, and it takes more of it on hover. The actions have to keep out of the way of both.
const ACTIONS_GAP_WITHOUT_LABEL_ACTION = 8;
const ACTIONS_GAP_ON_LABEL_HOVER = 24;

const revealed = css`
    opacity: 1;
    transform: translateX(0);
    pointer-events: auto;
`;

const Label = styled.div`
    min-width: 0;
    flex: 1;
`;

const Actions = styled.div<{ $hasLabelAction: boolean }>`
    flex: none;
    margin-left: ${({ $hasLabelAction }) =>
        $hasLabelAction ? 0 : ACTIONS_GAP_WITHOUT_LABEL_ACTION}px;
    opacity: 0;
    pointer-events: none;
    transform: translateX(-8px);
    transition:
        opacity 0.2s ease-in-out,
        transform 0.2s ease-in-out,
        margin-left 0.2s ease-in-out;

    &:focus-within {
        ${revealed}
    }

    ${({ $hasLabelAction }) =>
        $hasLabelAction &&
        css`
            ${Label}:hover + & {
                margin-left: ${ACTIONS_GAP_ON_LABEL_HOVER}px;
            }
        `}
`;

const Wrapper = styled.div`
    &:hover ${Actions} {
        ${revealed}
    }

    @media ${belowBreakpoint(breakpoints.tablet)} {
        ${Actions} {
            ${revealed}
        }
    }
`;

type AddressHistoryRowProps = {
    item: ReceiveAddressItem;
    accountKey: AccountKey;
    disabled: boolean;
    isReceiveDisabled: boolean;
    receiveDisabledReason: ReactNode;
    isVerifyLoading: boolean;
    isVerifyDisabled: boolean;
    AmountComponent: ReceiveAmountComponent;
    onCopied: (path: string) => void;
    onVerify: (path: string) => void;
};

export const AddressHistoryRow = ({
    item,
    accountKey,
    disabled,
    isReceiveDisabled,
    receiveDisabledReason,
    isVerifyLoading,
    isVerifyDisabled,
    AmountComponent,
    onCopied,
    onVerify,
}: AddressHistoryRowProps) => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const isLabelActionEnabled = useSelector((state: SelectIsLabelActionEnabledState) =>
        account ? selectIsLabelActionEnabled(state, account.deviceState, accountKey) : false,
    );
    const currentFreshAddress = useSelector((state: ReceiveRootState) =>
        selectCurrentFreshAddress(state, accountKey),
    );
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

    return (
        <Wrapper data-testid={`@wallet/receive/used-address/${item.pathIndex}`}>
            <Row gap={16} justifyContent="space-between" padding={{ vertical: 16, horizontal: 24 }}>
                <Row gap={16} minWidth={0}>
                    {item.pathIndex !== undefined && (
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            {item.pathIndex}
                        </Text>
                    )}
                    <Row minWidth={0} flex="1">
                        <Label>
                            <AddressLabeling
                                accountDescriptor={account.descriptor}
                                networkSymbol={account.symbol}
                                deviceStaticSessionId={account.deviceState}
                                address={item.address}
                                label={item.label}
                                typographyStyle="body-sm"
                                isAddressTruncated={isReceiveDisabled}
                                isDisplayValueMultiline
                            />
                        </Label>
                        <Actions $hasLabelAction={isLabelActionEnabled}>
                            <Row gap={4}>
                                <Tooltip
                                    content={receiveDisabledReason}
                                    isActive={isReceiveDisabled}
                                >
                                    <IconButton
                                        size="small"
                                        intent="neutral"
                                        priority="secondary"
                                        icon={CopyIcon}
                                        isDisabled={isReceiveDisabled}
                                        tooltip={{
                                            content: <Translation id="RECEIVE_COPY_ADDRESS" />,
                                            isActive: !isReceiveDisabled,
                                        }}
                                        data-testid={`@wallet/receive/used-address/${item.pathIndex}/copy-button`}
                                        onClick={handleCopy}
                                    />
                                </Tooltip>
                                {canShareAddress() && (
                                    <Tooltip
                                        content={receiveDisabledReason}
                                        isActive={isReceiveDisabled}
                                    >
                                        <IconButton
                                            size="small"
                                            intent="neutral"
                                            priority="secondary"
                                            icon={ShareNetworkIcon}
                                            isDisabled={isReceiveDisabled}
                                            tooltip={{
                                                content: <Translation id="RECEIVE_SHARE" />,
                                                isActive: !isReceiveDisabled,
                                            }}
                                            data-testid={`@wallet/receive/used-address/${item.pathIndex}/share-button`}
                                            onClick={handleShare}
                                        />
                                    </Tooltip>
                                )}
                                {!isWatchOnlyAccount(account) && (
                                    <Tooltip
                                        content={receiveDisabledReason}
                                        isActive={isReceiveDisabled}
                                    >
                                        <IconButton
                                            size="small"
                                            intent="neutral"
                                            priority="secondary"
                                            icon={ShieldCheckIcon}
                                            isDisabled={
                                                disabled || isReceiveDisabled || isVerifyDisabled
                                            }
                                            isLoading={isVerifyLoading}
                                            tooltip={{
                                                content: <Translation id="TR_VERIFY" />,
                                                isActive: !isReceiveDisabled,
                                            }}
                                            data-testid={`@wallet/receive/used-address/${item.pathIndex}/verify-button`}
                                            onClick={() => onVerify(item.path)}
                                        />
                                    </Tooltip>
                                )}
                            </Row>
                        </Actions>
                    </Row>
                </Row>
                <Text typographyStyle="body-sm">
                    {item.received ? (
                        <AmountComponent value={item.received} networkSymbol={account.symbol} />
                    ) : (
                        <Text intent="neutral" priority="secondary">
                            <Translation id="RECEIVE_TABLE_NOT_USED" />
                        </Text>
                    )}
                </Text>
            </Row>
        </Wrapper>
    );
};
