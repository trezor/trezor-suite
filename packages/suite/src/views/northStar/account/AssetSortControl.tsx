import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { SelectBar } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { northStarActions, selectAssetSort } from '../state/northStarSlice';

/** Lists the account's assets by value or by network. The choice lasts until Suite is closed. */
export const AssetSortControl = () => {
    const assetSort = useSelector(selectAssetSort);
    const { dispatch } = useServices(injectDispatch);

    return (
        <SelectBar
            size="small"
            orientation="horizontal"
            label={<Translation id="TR_NS_SORT_BY" />}
            selectedOption={assetSort}
            options={[
                { label: <Translation id="TR_NS_SORT_VALUE" />, value: 'value' },
                { label: <Translation id="TR_NS_NETWORK" />, value: 'network' },
            ]}
            onChange={value => dispatch(northStarActions.setAssetSort(value))}
            data-testid="@north-star/account-page/asset-sort"
        />
    );
};
