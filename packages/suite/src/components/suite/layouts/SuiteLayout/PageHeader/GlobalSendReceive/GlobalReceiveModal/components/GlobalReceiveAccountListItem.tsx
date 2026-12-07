import { AccountLabel } from '@suite/account';
import { Address } from '@suite/address';
import { AssetItemIdentityLayout, AssetItemLayout } from '@suite/assets';
import { type TradingAssetOption, getUnusedAddressFromAccount } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { CardList } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { GlobalReceiveAccountAssetAmount } from './GlobalReceiveAccountAssetAmount';
import { GlobalReceiveAccountTotalAmount } from './GlobalReceiveAccountTotalAmount';

type GlobalReceiveAccountListItemProps = {
    account: Account;
    /** The asset being received; without one the row sums up the whole account. */
    asset?: TradingAssetOption;
    iconSize: 24 | 40;
    onClick: (account: Account) => void;
    variant: 'card' | 'plain';
};

export const GlobalReceiveAccountListItem = ({
    account,
    asset,
    iconSize,
    onClick,
    variant,
}: GlobalReceiveAccountListItemProps) => {
    const { address } = getUnusedAddressFromAccount(account);
    const dataTestId = `@global-receive-account/${account.accountType}/${account.symbol}/${account.index}`;

    const content = (
        <>
            <AssetItemIdentityLayout
                icon={<TokenIcon networkSymbol={account.symbol} size={iconSize} />}
                primaryContent={
                    <AccountLabel
                        account={account}
                        accountTypeBadgeSize="small"
                        showAccountTypeBadge
                    />
                }
                secondaryContent={
                    address === undefined ? undefined : (
                        <Address
                            value={address}
                            intent="neutral"
                            priority="secondary"
                            typographyStyle="body-sm"
                            isTruncated
                        />
                    )
                }
            />
            {asset === undefined ? (
                <GlobalReceiveAccountTotalAmount account={account} />
            ) : (
                <GlobalReceiveAccountAssetAmount account={account} asset={asset} />
            )}
        </>
    );

    if (variant === 'plain') {
        return (
            <AssetItemLayout data-testid={dataTestId} onClick={() => onClick(account)}>
                {content}
            </AssetItemLayout>
        );
    }

    return (
        <CardList.Item data-testid={dataTestId} onClick={() => onClick(account)}>
            {content}
        </CardList.Item>
    );
};
