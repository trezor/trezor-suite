import { useSelector } from 'react-redux';

import {
    type AssetDetailState,
    type AssetsRootState,
    selectAssetTokenInfo,
    selectWalletAssetCandidateAccounts,
} from '@suite-common/assets';
import {
    type DeviceRootState,
    selectDeviceKeyByStaticSessionId,
    selectIsPortfolioTrackerDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { isStellarContractToken } from '@suite-common/wallet-utils';
import { Translation } from '@suite-native/intl';
import { useStartStellarTokenDeactivation } from '@suite-native-app/module-stellar-token-management';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetSettingsAction } from './AssetSettingsAction';

type AssetSettingsDeactivateTokenActionProps = {
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    onOpenDeactivateTokenAccounts: () => void;
    onClose: () => void;
};

export const AssetSettingsDeactivateTokenAction = ({
    networkSymbol,
    tokenContract,
    onOpenDeactivateTokenAccounts,
    onClose,
}: AssetSettingsDeactivateTokenActionProps) => {
    const accounts = useSelector((state: AssetDetailState) =>
        selectWalletAssetCandidateAccounts(
            state,
            networkSymbol,
            tokenContract,
            selectSelectedDeviceKey(state),
        ),
    );
    const tokenInfo = useSelector((state: AssetsRootState) =>
        selectAssetTokenInfo(state, networkSymbol, tokenContract, selectSelectedDeviceKey(state)),
    );
    // The candidate accounts belong to one wallet, whose device signs the deactivation.
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(
            state,
            selectDeviceKeyByStaticSessionId(state, accounts[0]?.deviceState),
        ),
    );
    const { startDeactivation } = useStartStellarTokenDeactivation();

    if (
        tokenContract === undefined ||
        tokenInfo === null ||
        isStellarContractToken(tokenInfo) ||
        getNetwork(networkSymbol).networkType !== 'stellar' ||
        isPortfolioTrackerDevice ||
        accounts.length === 0
    ) {
        return null;
    }

    const handleDeactivateToken = () => {
        const [onlyAccount] = accounts;

        if (accounts.length === 1 && onlyAccount !== undefined) {
            onClose();
            startDeactivation({
                accountKey: onlyAccount.key,
                tokenContract,
                tokenBalance:
                    onlyAccount.tokens?.find(token => token.contract === tokenContract)?.balance ??
                    null,
            });

            return;
        }

        onOpenDeactivateTokenAccounts();
    };

    return (
        <AssetSettingsAction
            iconName="coinSlash"
            label={<Translation id="moduleStellarToken.accountDetail.deactivateToken" />}
            onPress={handleDeactivateToken}
            testID="@asset-detail/settings/deactivate-token-button"
        />
    );
};
