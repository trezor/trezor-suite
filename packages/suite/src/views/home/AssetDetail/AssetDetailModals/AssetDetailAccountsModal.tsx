import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation, type TranslationKey } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { selectWalletAssetHoldings } from '@suite-common/assets';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { CardList } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AssetsModal } from '#src/components/suite/asset-picker/components/AssetsModal/AssetsModal';
import { useSelector } from '#src/hooks/suite/useSelector';

import { AssetDetailAccountListItem } from './AssetDetailAccountListItem';
import { AssetDetailAssetDescription } from './AssetDetailAssetDescription';
import { ASSET_DETAIL_MODAL_MAX_HEIGHT } from './constants';

type AssetDetailAccountsModalProps = {
    assetKey: WalletAssetKey;
    action?: {
        headingId: TranslationKey;
        onSelect: (account: Account) => void;
    };
    onClose: () => void;
};

export const AssetDetailAccountsModal = ({
    assetKey,
    action,
    onClose,
}: AssetDetailAccountsModalProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const assetAccounts = useSelector(state =>
        selectWalletAssetHoldings(state, assetKey, action ? 'without-staking' : 'total'),
    );

    const openAccount = (account: Account) => {
        onClose();

        if (action) {
            action.onSelect(account);

            return;
        }

        analytics.report({
            type: events.navigateFlowEvent.name,
            payload: {
                action: 'navigate',
                type: 'account-detail',
                from: 'asset-detail',
                networkSymbol: account.symbol,
            },
        });
        dispatch(
            gotoThunk({
                routeName: 'wallet-index',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );
    };

    return (
        <AssetsModal
            heading={<Translation id={action?.headingId ?? 'TR_ASSET_DETAIL_ACCOUNTS'} />}
            description={<AssetDetailAssetDescription assetKey={assetKey} />}
            onClose={onClose}
            maxHeight={ASSET_DETAIL_MODAL_MAX_HEIGHT}
            padding={16}
            data-testid="@asset-detail/accounts"
        >
            <CardList>
                {assetAccounts.map(assetAccount => (
                    <AssetDetailAccountListItem
                        key={assetAccount.assetAccountKey}
                        assetAccount={assetAccount}
                        onClick={openAccount}
                    />
                ))}
            </CardList>
        </AssetsModal>
    );
};
