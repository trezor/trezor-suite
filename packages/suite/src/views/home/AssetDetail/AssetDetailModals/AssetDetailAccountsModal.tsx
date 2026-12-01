import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    selectListedWalletAssetContractAddress,
    selectWalletAccountKeysByAssetKey,
} from '@suite-common/assets';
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
    onClose: () => void;
};

export const AssetDetailAccountsModal = ({ assetKey, onClose }: AssetDetailAccountsModalProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const accountKeys = useSelector(state => selectWalletAccountKeysByAssetKey(state, assetKey));
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );

    const openAccount = (account: Account) => {
        onClose();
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
            heading={<Translation id="TR_ASSET_DETAIL_ACCOUNTS" />}
            description={<AssetDetailAssetDescription assetKey={assetKey} />}
            onClose={onClose}
            maxHeight={ASSET_DETAIL_MODAL_MAX_HEIGHT}
            padding={16}
            data-testid="@asset-detail/accounts"
        >
            <CardList>
                {accountKeys.map(accountKey => (
                    <AssetDetailAccountListItem
                        key={accountKey}
                        accountKey={accountKey}
                        contractAddress={contractAddress}
                        onClick={openAccount}
                    />
                ))}
            </CardList>
        </AssetsModal>
    );
};
