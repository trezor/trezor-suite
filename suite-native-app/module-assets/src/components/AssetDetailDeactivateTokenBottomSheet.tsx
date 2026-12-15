import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { type AssetDetailState, selectWalletAssetCandidateAccounts } from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { getNetwork } from '@suite-common/wallet-config';
import { type AccountKey } from '@suite-common/wallet-types';
import { BottomSheetModal, type BottomSheetModalRef, Card, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type AssetsStackParamList, type AssetsStackRoutes } from '@suite-native/navigation';
import { useStartStellarTokenDeactivation } from '@suite-native-app/module-stellar-token-management';

import { AssetDetailAccountListItem } from './AssetDetailAccountListItem';

type AssetDetailDeactivateTokenBottomSheetProps = {
    ref: BottomSheetModalRef;
    onClose: () => void;
};

export const AssetDetailDeactivateTokenBottomSheet = ({
    ref,
    onClose,
}: AssetDetailDeactivateTokenBottomSheetProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const accounts = useSelector((state: AssetDetailState) =>
        selectWalletAssetCandidateAccounts(
            state,
            networkSymbol,
            tokenContract,
            selectSelectedDeviceKey(state),
        ),
    );
    const { startDeactivation } = useStartStellarTokenDeactivation();

    const handleAccountPress = (accountKey: AccountKey) => {
        if (tokenContract === undefined) {
            return;
        }

        const account = accounts.find(({ key }) => key === accountKey);

        onClose();
        startDeactivation({
            accountKey,
            tokenContract,
            tokenBalance:
                account?.tokens?.find(token => token.contract === tokenContract)?.balance ?? null,
        });
    };

    return (
        <BottomSheetModal
            ref={ref}
            title={<Translation id="moduleStellarToken.accountDetail.deactivateToken" />}
            subtitle={getNetwork(networkSymbol).name}
            isCloseDisplayed
        >
            <VStack marginTop="sp16">
                <Card noPadding>
                    {accounts.map(account => (
                        <AssetDetailAccountListItem
                            key={account.key}
                            accountKey={account.key}
                            contractAddress={tokenContract}
                            onAccountPress={handleAccountPress}
                        />
                    ))}
                </Card>
            </VStack>
        </BottomSheetModal>
    );
};
