import { useState } from 'react';
import { useSelector } from 'react-redux';

import { AssetIcon, AssetName, AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { Column, Divider, GhostContainer, Icon, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretRightIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { AssetBalanceSection } from './AssetBalanceSection';
import { AssetTokenSection } from './AssetTokenSection';
import { DetailsSection } from './DetailsSection';
import { NetworkDetailsPanel } from './NetworkDetailsPanel';
import { type DetailsRootState, selectMultichainNetworkAccounts } from './detailsSelectors';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
    selectMultichainAssetByKey,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAssetKey } from '../multichainAccounts/multichainAccountTypes';
import { SidePanelFrame } from '../sidePanel/SidePanelFrame';
import { northStarActions } from '../state/northStarSlice';
import { NotInWalletState } from '../status/NotInWalletState';

type AssetDetailsPanelProps = {
    multichainAssetKey: MultichainAssetKey;
    networkSymbol?: NetworkSymbol;
    onClose: () => void;
};

/** Balance, token contract and network of one asset in one multi-chain account. */
export const AssetDetailsPanel = ({
    multichainAssetKey,
    networkSymbol,
    onClose,
}: AssetDetailsPanelProps) => {
    const listedAsset = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAssetByKey(state, multichainAssetKey),
    );
    // Hiding a token takes it out of the account's assets at once. The panel keeps what it last
    // knew, so the user can still read it and show the token again.
    const [lastKnownAsset, setLastKnownAsset] = useState(listedAsset);

    if (listedAsset !== undefined && listedAsset !== lastKnownAsset) {
        setLastKnownAsset(listedAsset);
    }

    const asset = listedAsset ?? lastKnownAsset;
    const multichainAccount = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, asset?.multichainAccountId),
    );
    const accounts = useSelector((state: DetailsRootState) =>
        selectMultichainNetworkAccounts(state, asset?.multichainAccountId, asset?.networkSymbol),
    );
    const { dispatch } = useServices(injectDispatch);

    if (asset === undefined || multichainAccount === undefined) {
        return (
            <SidePanelFrame
                shouldFocusOnOpen
                title={<Translation id="TR_NS_ASSET_DETAILS" />}
                onClose={onClose}
            >
                <NotInWalletState subject="asset" placement="panel" />
            </SidePanelFrame>
        );
    }

    if (networkSymbol !== undefined) {
        return (
            <NetworkDetailsPanel
                multichainAccountId={asset.multichainAccountId}
                networkSymbol={networkSymbol}
                onClose={onClose}
            />
        );
    }

    const { contractAddress } = asset;
    const holdingAccounts = accounts.filter(account => asset.accountKeys.includes(account.key));

    return (
        <SidePanelFrame
            shouldFocusOnOpen
            title={<Translation id="TR_NS_ASSET_DETAILS" />}
            onClose={onClose}
            data-testid="@north-star/asset-details"
        >
            <Row gap={12}>
                <AssetIcon
                    networkSymbol={asset.networkSymbol}
                    contractAddress={contractAddress}
                    size={48}
                />
                <Column alignItems="flex-start" minWidth={0}>
                    <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                        <AssetName
                            networkSymbol={asset.networkSymbol}
                            contractAddress={contractAddress}
                        />
                    </Text>
                    <Text typographyStyle="body-sm" color="contentSecondary">
                        <Translation
                            id="TR_NS_ASSET_IN_ACCOUNT"
                            values={{
                                symbol: (
                                    <AssetSymbol
                                        networkSymbol={asset.networkSymbol}
                                        contractAddress={contractAddress}
                                    />
                                ),
                                account: multichainAccount.name,
                            }}
                        />
                    </Text>
                </Column>
            </Row>
            <Divider margin={0} />
            <AssetBalanceSection
                networkSymbol={asset.networkSymbol}
                contractAddress={contractAddress}
                amount={asset.amount}
                accounts={holdingAccounts}
            />
            {contractAddress !== undefined && (
                <>
                    <Divider margin={0} />
                    <AssetTokenSection
                        networkSymbol={asset.networkSymbol}
                        contractAddress={contractAddress}
                        isHidden={listedAsset === undefined}
                    />
                </>
            )}
            <Divider margin={0} />
            <DetailsSection title={<Translation id="TR_NS_NETWORK" />}>
                <GhostContainer
                    width="100%"
                    borderRadius={10}
                    padding={{ vertical: 10, horizontal: 8 }}
                    onClick={() =>
                        dispatch(northStarActions.setSidePanelNetwork(asset.networkSymbol))
                    }
                    data-testid="@north-star/asset-details/network-settings"
                >
                    <Row gap={12} justifyContent="space-between">
                        <Column alignItems="flex-start">
                            <Text typographyStyle="body-md">
                                <Translation id="TR_NS_NETWORK_SETTINGS" />
                            </Text>
                            <Text typographyStyle="body-sm" color="contentSecondary">
                                {getNetwork(asset.networkSymbol).name}
                            </Text>
                        </Column>
                        <Icon as={CaretRightIcon} size={16} intent="neutral" priority="secondary" />
                    </Row>
                </GhostContainer>
            </DetailsSection>
        </SidePanelFrame>
    );
};
