import { type DeviceKey } from '@suite-common/suite-types';
import { IconButton, useBottomSheetModal } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';
import { ScreenHeader } from '@suite-native/navigation';

import { useOpenAssetDetailAccounts } from './AssetDetailAccountsBottomSheetProvider';
import { AssetDetailDeactivateTokenBottomSheet } from './AssetDetailDeactivateTokenBottomSheet';
import { AssetDetailScreenHeaderContent } from './AssetDetailScreenHeaderContent';
import { AssetDetailSignVerifyBottomSheet } from './AssetDetailSignVerifyBottomSheet';
import { AssetDetailWrapAssetBottomSheet } from './AssetDetailWrapAssetBottomSheet';
import { AssetSettingsBottomSheet } from './AssetSettingsBottomSheet';

type AssetDetailScreenHeaderProps = {
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailScreenHeader = ({ deviceKey }: AssetDetailScreenHeaderProps) => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
    const {
        bottomSheetRef: signVerifyBottomSheetRef,
        openModal: openSignVerifyModal,
        closeModal: closeSignVerifyModal,
    } = useBottomSheetModal();
    const {
        bottomSheetRef: wrapAssetBottomSheetRef,
        openModal: openWrapAssetModal,
        closeModal: closeWrapAssetModal,
    } = useBottomSheetModal();
    const {
        bottomSheetRef: deactivateTokenBottomSheetRef,
        openModal: openDeactivateTokenModal,
        closeModal: closeDeactivateTokenModal,
    } = useBottomSheetModal();
    const openAccountsModal = useOpenAssetDetailAccounts();
    const { translate } = useTranslate();

    return (
        <>
            <ScreenHeader
                customContent={<AssetDetailScreenHeaderContent />}
                rightIcon={
                    <IconButton
                        iconName="dotsThree"
                        intent="neutral"
                        priority="secondary"
                        size="medium"
                        accessibilityRole="button"
                        accessibilityLabel={translate(
                            'moduleAssets.assetDetailScreen.settings.openButtonAccessibilityLabel',
                        )}
                        onPress={openModal}
                        testID="@asset-detail/settings-button"
                    />
                }
            />
            <AssetSettingsBottomSheet
                ref={bottomSheetRef}
                deviceKey={deviceKey}
                onOpenAccounts={openAccountsModal}
                onOpenSignVerifyAccounts={openSignVerifyModal}
                onOpenWrappedNativeAccounts={openWrapAssetModal}
                onOpenDeactivateTokenAccounts={openDeactivateTokenModal}
                onClose={closeModal}
            />
            <AssetDetailSignVerifyBottomSheet
                ref={signVerifyBottomSheetRef}
                deviceKey={deviceKey}
                onClose={closeSignVerifyModal}
            />
            <AssetDetailWrapAssetBottomSheet
                ref={wrapAssetBottomSheetRef}
                deviceKey={deviceKey}
                onClose={closeWrapAssetModal}
            />
            <AssetDetailDeactivateTokenBottomSheet
                ref={deactivateTokenBottomSheetRef}
                deviceKey={deviceKey}
                onClose={closeDeactivateTokenModal}
            />
        </>
    );
};
