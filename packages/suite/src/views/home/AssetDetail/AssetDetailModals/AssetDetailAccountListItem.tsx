import { ASSET_TABLE_LINE_GAP } from '@suite/assets';
import { selectAccountAssetCryptoBalance } from '@suite-common/assets';
import { type TokenAddress } from '@suite-common/tokens';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { CardList, Column, Text } from '@trezor/components';

import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';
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
        selectAccountAssetCryptoBalance(state, accountKey, contractAddress),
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
            <Column alignItems="flex-end" gap={ASSET_TABLE_LINE_GAP}>
                <BaseCurrencyValue
                    amount={cryptoBalance}
                    symbol={account.symbol}
                    tokenAddress={contractAddress}
                />
                <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                    <FormattedCryptoAmount
                        value={cryptoBalance}
                        networkSymbol={account.symbol}
                        contractAddress={contractAddress}
                        isCompact
                    />
                </Text>
            </Column>
        </CardList.Item>
    );
};
