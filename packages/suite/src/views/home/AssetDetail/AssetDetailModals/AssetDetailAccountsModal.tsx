import { type ReactElement } from 'react';

import { Translation } from '@suite/intl';
import {
    selectListedWalletAssetContractAddress,
    selectWalletAccountKeysByAssetKey,
} from '@suite-common/assets';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { CardList } from '@trezor/components';

import { AssetsModal } from '#src/components/suite/asset-picker/components/AssetsModal/AssetsModal';
import { useOpenAccount } from '#src/components/wallet/assets/useOpenAccount';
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
    const openAccount = useOpenAccount({ from: 'asset-detail' });
    const assetAccountKeys = useSelector(state =>
        selectWalletAccountKeysByAssetKey(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );

    const handleAccountClick = (account: Account) => {
        onClose();
        openAccount(account);
    };

    return (
        <AssetsModal
            heading={heading ?? <Translation id="TR_ASSET_DETAIL_ACCOUNTS" />}
            description={<AssetDetailAssetDescription assetKey={assetKey} />}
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
                        onClick={onAccountClick ?? handleAccountClick}
                        data-testid={dataTestId}
                    />
                ))}
            </CardList>
        </AssetsModal>
    );
};
