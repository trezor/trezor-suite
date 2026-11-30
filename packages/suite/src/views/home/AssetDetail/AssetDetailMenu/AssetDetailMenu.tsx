import { type ReactElement, useRef, useState } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useExternalLink } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { gotoThunk, selectSettingsBackRoute } from '@suite/router';
import {
    selectHasWalletAsset,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetExplorerUrl,
    selectListedWalletAssetNetworkSymbol,
    selectListedWalletAssetSignVerifyAccounts,
    selectListedWalletAssetTokenInfo,
    selectWalletAccountsCountByAssetKey,
    selectWalletAssetHiddenReason,
} from '@suite-common/assets';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { getNetwork } from '@suite-common/wallet-config';
import { type WalletAssetKey, removeStellarContractTokenThunk } from '@suite-common/wallet-core';
import { type Account, type AddressType } from '@suite-common/wallet-types';
import { isStellarContractToken } from '@suite-common/wallet-utils';
import { isWalletConnectSupportedNetwork } from '@suite-common/walletconnect';
import {
    Column,
    Divider,
    Dropdown,
    type DropdownMenuItemProps,
    type DropdownRef,
    Icon,
    Row,
    Text,
} from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import {
    ArrowUpRightIcon,
    CaretRightIcon,
    EyeIcon,
    EyeSlashIcon,
    LinkIcon,
    ShieldWarningIcon,
    WalletIcon,
    XIcon,
} from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { getTokenAddressTranslationId } from '#src/utils/wallet/tokenUtils';
import { UnhideAssetModal } from '#src/views/dashboard/HiddenTokens/UnhideAssetModal';
import { AssetDetailAccountPickerModal } from '#src/views/home/AssetDetail/AssetDetailModals/AssetDetailAccountPickerModal';
import { AssetDetailAccountsModal } from '#src/views/home/AssetDetail/AssetDetailModals/AssetDetailAccountsModal';
import { AssetDetailSignVerifyModal } from '#src/views/home/AssetDetail/AssetDetailModals/AssetDetailSignVerifyModal';

import { AssetDetailMenuAddressField } from './AssetDetailMenuAddressField';
import { AssetDetailMenuNetworkRow } from './AssetDetailMenuNetworkRow';
import { AssetDetailStellarTokenDeactivation } from './AssetDetailStellarTokenDeactivation';
import { getAssetAddressFields } from './getAssetAddressFields';
import { selectStellarContractTokenWatchingAccounts } from './selectStellarContractTokenWatchingAccounts';

type AssetDetailMenuProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailMenu = ({ assetKey }: AssetDetailMenuProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );
    const accountCount = useSelector(state => selectWalletAccountsCountByAssetKey(state, assetKey));
    const hasWalletAsset = useSelector(state => selectHasWalletAsset(state, assetKey));
    const tokenInfo = useSelector(state => selectListedWalletAssetTokenInfo(state, assetKey));
    const hiddenReason = useSelector(state => selectWalletAssetHiddenReason(state, assetKey));
    const signVerifyAccounts = useSelector(state =>
        selectListedWalletAssetSignVerifyAccounts(state, assetKey),
    );
    const explorerUrl = useExternalLink(
        useSelector(state => selectListedWalletAssetExplorerUrl(state, assetKey)),
    );
    const contractTokenWatchingAccounts = useSelector(state =>
        selectStellarContractTokenWatchingAccounts(state, assetKey),
    );
    const previousRoute = useSelector(selectSettingsBackRoute);
    const dropdownRef = useRef<DropdownRef>(null);
    const [isUnhideModalOpen, setIsUnhideModalOpen] = useState(false);
    const [isAccountsModalOpen, setIsAccountsModalOpen] = useState(false);
    const [isSignVerifyModalOpen, setIsSignVerifyModalOpen] = useState(false);
    const [isDeactivationOpen, setIsDeactivationOpen] = useState(false);
    const [isRemovalAccountPickerOpen, setIsRemovalAccountPickerOpen] = useState(false);

    if (networkSymbol === undefined) {
        return null;
    }

    const closeMenu = () => dropdownRef.current?.close();

    const reportMenuOpen = (isOpen: boolean) => {
        if (!isOpen) {
            return;
        }

        analytics.report({
            type: events.assetsActionsEvent.name,
            payload: {
                action: 'more-menu',
                networkSymbol,
                ...(contractAddress ? { contractAddress } : {}),
            },
        });
    };

    const addressFieldLabels: Record<AddressType, ReactElement> = {
        contract: (
            <Translation id={getTokenAddressTranslationId(getNetwork(networkSymbol).networkType)} />
        ),
        fingerprint: <Translation id="TR_CARDANO_FINGERPRINT_HEADLINE" />,
        policyId: <Translation id="TR_ASSET_DETAIL_POLICY_ID" />,
    };

    const goToSignVerify = (account: Account) => {
        setIsSignVerifyModalOpen(false);
        dispatch(
            gotoThunk({
                routeName: 'wallet-sign-verify',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );
    };

    const startSignVerify = () => {
        const [onlyAccount] = signVerifyAccounts;

        if (signVerifyAccounts.length === 1 && onlyAccount !== undefined) {
            goToSignVerify(onlyAccount);

            return;
        }

        setIsSignVerifyModalOpen(true);
    };

    const goToConnectedApps = () => dispatch(gotoThunk({ routeName: 'settings-connected-apps' }));

    const setTokenStatus = (status: TokenManagementAction) => {
        if (contractAddress === undefined) {
            return;
        }

        dispatch(
            tokenDefinitionsActions.setTokenStatus({
                symbol: networkSymbol,
                contractAddress,
                status,
                type: DefinitionType.COIN,
            }),
        );
    };

    const hideToken = () => {
        if (contractAddress === undefined) {
            return;
        }

        analytics.report({
            type: events.assetsActionsEvent.name,
            payload: { action: 'hide-token', networkSymbol, contractAddress },
        });
        setTokenStatus(TokenManagementAction.HIDE);
    };

    const showToken = () => {
        if (hiddenReason === 'unrecognized') {
            setIsUnhideModalOpen(true);

            return;
        }

        setTokenStatus(TokenManagementAction.SHOW);
    };

    const removeContractToken = (account: Account) => {
        if (contractAddress === undefined) {
            return;
        }

        setIsRemovalAccountPickerOpen(false);
        dispatch(
            removeStellarContractTokenThunk({
                accountKey: account.key,
                contract: contractAddress,
            }),
        );

        if (contractTokenWatchingAccounts.length === 1) {
            dispatch(gotoThunk({ routeName: previousRoute.name, params: previousRoute.params }));
        }
    };

    const startContractTokenRemoval = () => {
        const [onlyAccount] = contractTokenWatchingAccounts;

        if (contractTokenWatchingAccounts.length === 1 && onlyAccount !== undefined) {
            removeContractToken(onlyAccount);

            return;
        }

        setIsRemovalAccountPickerOpen(true);
    };

    const openExplorer = () => {
        analytics.report({
            type: events.appExternalLinkEvent.name,
            payload: { from: 'asset-detail', type: 'viewInExplorer' },
        });
        window.open(explorerUrl, '_blank');
    };

    const addressFields = getAssetAddressFields(tokenInfo);
    const isStellarTrustlineToken =
        getNetwork(networkSymbol).networkType === 'stellar' &&
        tokenInfo !== null &&
        !isStellarContractToken(tokenInfo);

    const items: DropdownMenuItemProps[] = [
        {
            label: <Translation id="TR_ASSET_DETAIL_ACCOUNTS" />,
            icon: WalletIcon,
            rightContent: (
                <Row gap={4}>
                    <Text intent="neutral" priority="secondary">
                        {accountCount}
                    </Text>
                    <Icon as={CaretRightIcon} size={16} intent="neutral" />
                </Row>
            ),
            onClick: () => setIsAccountsModalOpen(true),
            isHidden: accountCount === 0,
            'data-testid': '@asset-detail/menu/accounts',
        },
        {
            label: <Translation id="TR_NAV_SIGN_AND_VERIFY" />,
            icon: ShieldWarningIcon,
            onClick: startSignVerify,
            isHidden: signVerifyAccounts.length === 0,
            'data-testid': '@asset-detail/menu/sign-verify',
        },
        {
            label: <Translation id="TR_WALLETCONNECT" />,
            icon: LinkIcon,
            onClick: goToConnectedApps,
            isHidden: !isWalletConnectSupportedNetwork(networkSymbol),
            'data-testid': '@asset-detail/menu/walletconnect',
        },
        {
            label: <Translation id="TR_HIDE_TOKEN" />,
            icon: EyeSlashIcon,
            onClick: hideToken,
            isHidden:
                contractAddress === undefined || hiddenReason !== undefined || !hasWalletAsset,
            'data-testid': '@asset-detail/menu/hide-token',
        },
        {
            label: <Translation id="TR_UNHIDE_TOKEN" />,
            icon: EyeIcon,
            onClick: showToken,
            isHidden: hiddenReason === undefined,
            'data-testid': '@asset-detail/menu/show-token',
        },
        {
            label: <Translation id="TR_DEACTIVATE_TOKEN" />,
            icon: XIcon,
            onClick: () => setIsDeactivationOpen(true),
            isHidden: !isStellarTrustlineToken,
            'data-testid': '@asset-detail/menu/deactivate-token',
        },
        {
            label: <Translation id="TR_REMOVE_TOKEN" />,
            icon: XIcon,
            onClick: startContractTokenRemoval,
            isHidden: contractTokenWatchingAccounts.length === 0,
            'data-testid': '@asset-detail/menu/remove-token',
        },
        {
            label: <Translation id="TR_VIEW_IN_EXPLORER" />,
            icon: ArrowUpRightIcon,
            onClick: openExplorer,
            isHidden: explorerUrl === undefined,
            hasSeparatorBefore: true,
            'data-testid': '@asset-detail/menu/explorer',
        },
    ];

    return (
        <>
            <Dropdown
                ref={dropdownRef}
                placement={{ position: 'bottom', alignment: 'end' }}
                tooltip={{ content: <Translation id="TR_SHOW_MORE" /> }}
                minWidth={280}
                onOpenChange={reportMenuOpen}
                content={
                    <Column alignItems="stretch">
                        <AssetDetailMenuNetworkRow symbol={networkSymbol} />
                        <Divider margin={{ top: 8, bottom: 0 }} />
                        {addressFields.length > 0 && (
                            <>
                                {addressFields.map(field => (
                                    <AssetDetailMenuAddressField
                                        key={field.type}
                                        field={field}
                                        label={addressFieldLabels[field.type]}
                                        onCopy={closeMenu}
                                    />
                                ))}
                                <Divider margin={{ top: 8, bottom: 0 }} />
                            </>
                        )}
                    </Column>
                }
                items={items}
                data-testid="@asset-detail/menu"
            />
            {isSignVerifyModalOpen && (
                <AssetDetailSignVerifyModal
                    symbol={networkSymbol}
                    accounts={signVerifyAccounts}
                    onAccountClick={goToSignVerify}
                    onClose={() => setIsSignVerifyModalOpen(false)}
                />
            )}
            {isAccountsModalOpen && (
                <AssetDetailAccountsModal
                    assetKey={assetKey}
                    onClose={() => setIsAccountsModalOpen(false)}
                />
            )}
            {isDeactivationOpen && contractAddress !== undefined && (
                <AssetDetailStellarTokenDeactivation
                    assetKey={assetKey}
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    onClose={() => setIsDeactivationOpen(false)}
                />
            )}
            {isRemovalAccountPickerOpen && (
                <AssetDetailAccountPickerModal
                    assetKey={assetKey}
                    heading={<Translation id="TR_REMOVE_TOKEN" />}
                    accounts={contractTokenWatchingAccounts}
                    onAccountClick={removeContractToken}
                    onClose={() => setIsRemovalAccountPickerOpen(false)}
                    data-testid="@asset-detail/remove-token"
                />
            )}
            {isUnhideModalOpen && hiddenReason !== undefined && (
                <UnhideAssetModal
                    assetKey={assetKey}
                    reason={hiddenReason}
                    onCancel={() => setIsUnhideModalOpen(false)}
                />
            )}
        </>
    );
};
