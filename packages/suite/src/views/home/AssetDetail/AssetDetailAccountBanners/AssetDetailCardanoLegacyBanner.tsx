import { useIntl } from 'react-intl';

import { AccountLabelText } from '@suite/account';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { selectWalletAssetCardanoLegacyAccounts } from '@suite-common/assets';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Link, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { CardanoLegacyBanner } from '#src/components/wallet/WalletLayout/AccountBanners/CardanoLegacyBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type AccountLinkProps = {
    account: Account;
};

const AccountLink = ({ account }: AccountLinkProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { symbol, index, accountType } = account;

    const openAccount = () =>
        dispatch(
            gotoThunk({
                routeName: 'wallet-index',
                params: { symbol, accountIndex: index, accountType },
            }),
        );

    return (
        <Text intent="neutral">
            <Link onClick={openAccount}>
                <AccountLabelText account={account} />
            </Link>
        </Text>
    );
};

type AssetDetailCardanoLegacyBannerProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailCardanoLegacyBanner = ({
    assetKey,
}: AssetDetailCardanoLegacyBannerProps) => {
    const intl = useIntl();
    const accounts = useSelector(state => selectWalletAssetCardanoLegacyAccounts(state, assetKey));

    if (accounts.length === 0) return null;

    return (
        <CardanoLegacyBanner
            description={
                <Translation
                    id="TR_ASSET_DETAIL_CARDANO_LEGACY_BANNER"
                    values={{
                        count: accounts.length,
                        accounts: intl.formatList(
                            accounts.map(account => (
                                <AccountLink key={account.key} account={account} />
                            )),
                            { type: 'conjunction', style: 'long' },
                        ),
                    }}
                />
            }
        />
    );
};
