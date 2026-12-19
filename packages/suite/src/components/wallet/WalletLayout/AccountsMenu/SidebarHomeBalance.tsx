import { AssetFiatValue } from '@suite/assets';
import { selectHomeAssetTotals } from '@suite-common/assets';
import {
    selectAllSuccessfulAccountsToList,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Text } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

export const SidebarHomeBalance = () => {
    const { fiatValue } = useSelector(selectHomeAssetTotals);
    const isDiscovering = useSelector(selectHasRunningDiscovery);
    const hasAccounts = useSelector(state => selectAllSuccessfulAccountsToList(state).length > 0);

    if (isDiscovering || !hasAccounts) return null;

    return (
        <Text
            typographyStyle="body-sm-strong"
            ellipsisLineCount={1}
            minWidth={0}
            data-testid="@account-menu/home-balance"
        >
            <AssetFiatValue amount={fiatValue ? asBaseCurrencyAmount(fiatValue) : null} />
        </Text>
    );
};
