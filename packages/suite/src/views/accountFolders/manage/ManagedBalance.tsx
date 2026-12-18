import { useSelector } from 'react-redux';

import { AssetFiatValue } from '@suite/assets';
import { type AssetTableState } from '@suite-common/assets';
import { type AccountKey, asBaseCurrencyAmount } from '@suite-common/wallet-types';

import { selectAccountFolderAssets } from '../detail/accountFolderSelectors';

type ManagedBalanceProps = { accountKeys: readonly AccountKey[] | AccountKey };

export const ManagedBalance = ({ accountKeys }: ManagedBalanceProps) => {
    const { total, isApproximate } = useSelector((state: AssetTableState) =>
        selectAccountFolderAssets(state, accountKeys),
    );

    return (
        <span>
            {total && isApproximate && '≈ '}
            <AssetFiatValue amount={total ? asBaseCurrencyAmount(total) : null} />
        </span>
    );
};
