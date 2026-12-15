import { type ReactElement } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    selectListedWalletAssetContractAddress,
    selectWalletAccountKeysByAssetKey,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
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
    /** Says what an account is picked for; left out where the modal only lists them. */
    heading?: ReactElement;
    /** The accounts to pick from, every account of the asset when left out. */
    accountKeys?: readonly AccountKey[];
    /** What picking an account does; it opens the account when left out. */
    onAccountClick?: (account: Account) => void;
    onClose: () => void;
    'data-testid'?: string;
};

export const AssetDetailAccountsModal = ({
    assetKey,
    heading,
    accountKeys,
    onAccountClick,
    onClose,
    'data-testid': dataTestId = '@asset-detail/accounts',
}: AssetDetailAccountsModalProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const assetAccountKeys = useSelector(state =>
        selectWalletAccountKeysByAssetKey(state, assetKey, selectedDeviceKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, selectedDeviceKey),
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
            heading={heading ?? <Translation id="TR_ASSET_DETAIL_ACCOUNTS" />}
            description={
                <AssetDetailAssetDescription assetKey={assetKey} deviceKey={selectedDeviceKey} />
            }
            onClose={onClose}
            maxHeight={ASSET_DETAIL_MODAL_MAX_HEIGHT}
            padding={16}
            data-testid={dataTestId}
        >
            <CardList>
                {(accountKeys ?? assetAccountKeys).map(accountKey => (
                    <AssetDetailAccountListItem
                        key={accountKey}
                        accountKey={accountKey}
                        contractAddress={contractAddress}
                        onClick={onAccountClick ?? openAccount}
                        data-testid={dataTestId}
                    />
                ))}
            </CardList>
        </AssetsModal>
    );
};
