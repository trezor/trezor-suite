import { useSelector } from 'react-redux';

import { type AssetsRootState, selectAssetTokenInfo } from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetDetailAddressField } from './AssetDetailAddressField';

type AssetSettingsTokenDetailsSectionProps = {
    deviceKey: DeviceKey | undefined;
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
};

export const AssetSettingsTokenDetailsSection = ({
    deviceKey,
    networkSymbol,
    tokenContract,
}: AssetSettingsTokenDetailsSectionProps) => {
    const tokenInfo = useSelector((state: AssetsRootState) =>
        selectAssetTokenInfo(state, networkSymbol, tokenContract, deviceKey),
    );

    if (!tokenInfo) return null;

    return (
        <VStack>
            {tokenInfo.policyId ? (
                <>
                    {tokenInfo.fingerprint && (
                        <AssetDetailAddressField
                            label={
                                <Translation id="transactionManagement.review.outputs.cardanoFingerprintLabel" />
                            }
                            value={tokenInfo.fingerprint}
                            addressType="fingerprint"
                            testID="@asset-detail/settings/fingerprint"
                        />
                    )}
                    <AssetDetailAddressField
                        label={
                            <Translation id="moduleAssets.assetDetailScreen.settings.policyId" />
                        }
                        value={tokenInfo.policyId}
                        addressType="policyId"
                        testID="@asset-detail/settings/policy-id"
                    />
                </>
            ) : (
                <AssetDetailAddressField
                    label={
                        <Translation id="moduleAccountManagement.tokenSettings.contractAddress" />
                    }
                    value={tokenInfo.contract}
                    addressType="contract"
                    testID="@asset-detail/settings/contract-address"
                />
            )}
        </VStack>
    );
};
