import { AssetItemBalance } from '@suite/assets';
import { selectAccountAssetCryptoBalance } from '@suite-common/assets';
import { type TokenAddress } from '@suite-common/tokens';
import { selectAccountByKey, selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { CardList } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailAccountIdentity } from './AssetDetailAccountIdentity';

type AssetDetailAccountListItemProps = {
    accountKey: AccountKey;
    contractAddress: TokenAddress | undefined;
    onClick: (account: Account) => void;
    'data-testid': string;
};

export const AssetDetailAccountListItem = ({
    accountKey,
    contractAddress,
    onClick,
    'data-testid': dataTestId,
}: AssetDetailAccountListItemProps) => {
    const account = useSelector(state => selectAccountByKey(state, accountKey));
    const cryptoBalance = useSelector(state =>
        selectAccountAssetCryptoBalance(state, { accountKey, contractAddress }),
    );

    const fiatAmount = useSelector(state =>
        account === null
            ? null
            : selectFiatFromCryptoValue(state, cryptoBalance, account.symbol, contractAddress),
    );

    if (account === null) {
        return null;
    }

    return (
        <CardList.Item onClick={() => onClick(account)}>
            <AssetDetailAccountIdentity
                account={account}
                data-testid={`${dataTestId}/${account.accountType}/${account.index}`}
            />
            <AssetItemBalance
                networkSymbol={account.symbol}
                contractAddress={contractAddress}
                balance={{ cryptoAmount: cryptoBalance, fiatAmount }}
            />
        </CardList.Item>
    );
};
