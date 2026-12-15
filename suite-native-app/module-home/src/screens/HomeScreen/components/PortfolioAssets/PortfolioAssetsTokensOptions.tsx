import { useSelector } from 'react-redux';

import {
    type AssetTableState,
    selectHiddenWalletAssetCount,
    selectSmallBalanceSummary,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { Divider } from '@suite-native/atoms';

import { PortfolioAssetsHiddenTokensOption } from './PortfolioAssetsHiddenTokensOption';
import { PortfolioAssetsSmallBalancesSwitch } from './PortfolioAssetsSmallBalancesSwitch';
import { PortfolioAssetsViewOptionsSectionLabel } from './PortfolioAssetsViewOptionsSectionLabel';

type PortfolioAssetsTokensOptionsProps = {
    deviceKey: DeviceKey | undefined;
    onSmallBalancesChange: (areShown: boolean) => void;
    onHiddenTokensPress: () => void;
};

export const PortfolioAssetsTokensOptions = ({
    deviceKey,
    onSmallBalancesChange,
    onHiddenTokensPress,
}: PortfolioAssetsTokensOptionsProps) => {
    const smallBalances = useSelector((state: AssetTableState) =>
        selectSmallBalanceSummary(state, deviceKey),
    );
    const hiddenTokenCount = useSelector((state: AssetTableState) =>
        selectHiddenWalletAssetCount(state, deviceKey),
    );

    const hasHiddenTokens = hiddenTokenCount > 0;

    if (smallBalances === undefined && !hasHiddenTokens) {
        return null;
    }

    return (
        <>
            <Divider marginVertical="sp6" />
            <PortfolioAssetsViewOptionsSectionLabel labelId="moduleHome.assets.viewOptionsSheet.tokens" />
            <PortfolioAssetsSmallBalancesSwitch
                deviceKey={deviceKey}
                onChange={onSmallBalancesChange}
            />
            {hasHiddenTokens && (
                <PortfolioAssetsHiddenTokensOption
                    hiddenTokenCount={hiddenTokenCount}
                    onPress={onHiddenTokensPress}
                />
            )}
        </>
    );
};
