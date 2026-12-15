import { useState } from 'react';

import { Translation } from '@suite/intl';
import { gotoThunk, selectSettingsBackRoute } from '@suite/router';
import { selectWalletAssetCandidateAccounts } from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { type WalletAssetKey, selectAccountByKey } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { StellarManageTokenModal } from '#src/components/suite/modals/ReduxModal/UserContextModal/StellarManageTokenModal';
import { useSelector } from '#src/hooks/suite/useSelector';
import { AssetDetailAccountPickerModal } from '#src/views/home/AssetDetail/AssetDetailModals/AssetDetailAccountPickerModal';

type AssetDetailStellarTokenDeactivationProps = {
    assetKey: WalletAssetKey;
    deviceKey: DeviceKey | undefined;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress;
    onClose: () => void;
};

export const AssetDetailStellarTokenDeactivation = ({
    assetKey,
    deviceKey,
    networkSymbol,
    contractAddress,
    onClose,
}: AssetDetailStellarTokenDeactivationProps) => {
    const accounts = useSelector(state =>
        selectWalletAssetCandidateAccounts(state, networkSymbol, contractAddress, deviceKey),
    );
    const previousRoute = useSelector(selectSettingsBackRoute);
    const [chosenAccountKey, setChosenAccountKey] = useState(
        accounts.length === 1 ? accounts[0]?.key : undefined,
    );
    const chosenAccount = useSelector(state => selectAccountByKey(state, chosenAccountKey));

    const { dispatch } = useServices(injectDispatch);

    const leaveAssetWithoutAccounts = () => {
        if (accounts.length === 1) {
            dispatch(gotoThunk({ routeName: previousRoute.name, params: previousRoute.params }));
        }
    };

    if (chosenAccount === null) {
        return (
            <AssetDetailAccountPickerModal
                assetKey={assetKey}
                deviceKey={deviceKey}
                heading={<Translation id="TR_DEACTIVATE_TOKEN" />}
                accounts={accounts}
                onAccountClick={account => setChosenAccountKey(account.key)}
                onClose={onClose}
                data-testid="@asset-detail/deactivate-token"
            />
        );
    }

    const tokenBalance =
        chosenAccount.tokens?.find(token => token.contract === contractAddress)?.balance ?? '0';

    return (
        <StellarManageTokenModal
            mode="deactivate"
            symbol={networkSymbol}
            contractAddress={contractAddress}
            account={chosenAccount}
            tokenBalance={tokenBalance}
            onSuccess={leaveAssetWithoutAccounts}
            onCancel={onClose}
        />
    );
};
