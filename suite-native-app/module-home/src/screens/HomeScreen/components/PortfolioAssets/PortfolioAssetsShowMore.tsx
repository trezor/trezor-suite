import { useSelector } from 'react-redux';

import {
    ASSET_TABLE_ROW_LIMIT,
    type AssetTableState,
    selectIsHomeAssetTableFoldable,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { WalletAssetCardSegment } from '@suite-native/assets';
import { Divider } from '@suite-native/atoms';

import { PortfolioAssetsShowMoreButton } from './PortfolioAssetsShowMoreButton';
import { type HomeScreenRootState, selectIsAssetListLoading } from '../../homescreenSelectors';

type PortfolioAssetsShowMoreProps = {
    isExpanded: boolean;
    onPress: () => void;
};

export const PortfolioAssetsShowMore = ({ isExpanded, onPress }: PortfolioAssetsShowMoreProps) => {
    const isFoldable = useSelector((state: AssetTableState) =>
        selectIsHomeAssetTableFoldable(
            state,
            ASSET_TABLE_ROW_LIMIT,
            selectSelectedDeviceKey(state),
        ),
    );
    const isAssetListLoading = useSelector((state: HomeScreenRootState) =>
        selectIsAssetListLoading(state, selectSelectedDeviceKey(state)),
    );

    if (!isFoldable) {
        return null;
    }

    return (
        <WalletAssetCardSegment isLast>
            <Divider />
            <PortfolioAssetsShowMoreButton
                isExpanded={isExpanded}
                isLoading={isAssetListLoading}
                onPress={onPress}
            />
        </WalletAssetCardSegment>
    );
};
