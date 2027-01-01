import { AssetItemBalance } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectAccountAssetCryptoBalance } from '@suite-common/assets';
import { type TokenAddress } from '@suite-common/tokens';
import { selectAccountByKey, selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { isAccountFailed } from '@suite-common/wallet-utils';
import { CardList, Icon, Row, Text } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';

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
            {isAccountFailed(account) ? (
                <Row gap={4} data-testid={`${dataTestId}/failed-to-load`}>
                    <Text typographyStyle="body-xs" color="contentTertiary" textWrap="nowrap">
                        <Translation id="TR_ASSET_DETAIL_ACCOUNT_FAILED_TO_LOAD" />
                    </Text>
                    <Icon size={16} as={WarningIcon} color="contentTertiary" />
                </Row>
            ) : (
                <AssetItemBalance
                    networkSymbol={account.symbol}
                    contractAddress={contractAddress}
                    balance={{ cryptoAmount: cryptoBalance, fiatAmount }}
                />
            )}
        </CardList.Item>
    );
};
