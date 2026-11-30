import { Translation } from '@suite/intl';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { CardList } from '@trezor/components';

import { AssetsModal } from '#src/components/suite/asset-picker/components/AssetsModal/AssetsModal';

import { AssetDetailAccountIdentity } from './AssetDetailAccountIdentity';
import { AssetDetailAssetDescription } from './AssetDetailAssetDescription';
import { ASSET_DETAIL_MODAL_MAX_HEIGHT } from './constants';

type AssetDetailDeactivateTokenAccountsModalProps = {
    assetKey: WalletAssetKey;
    accounts: readonly Account[];
    onAccountClick: (account: Account) => void;
    onClose: () => void;
};

export const AssetDetailDeactivateTokenAccountsModal = ({
    assetKey,
    accounts,
    onAccountClick,
    onClose,
}: AssetDetailDeactivateTokenAccountsModalProps) => (
    <AssetsModal
        heading={<Translation id="TR_DEACTIVATE_TOKEN" />}
        description={<AssetDetailAssetDescription assetKey={assetKey} />}
        onClose={onClose}
        maxHeight={ASSET_DETAIL_MODAL_MAX_HEIGHT}
        padding={16}
        data-testid="@asset-detail/deactivate-token"
    >
        <CardList>
            {accounts.map(account => (
                <CardList.Item key={account.key} onClick={() => onAccountClick(account)}>
                    <AssetDetailAccountIdentity
                        account={account}
                        data-testid={`@asset-detail/deactivate-token/${account.accountType}/${account.index}`}
                    />
                </CardList.Item>
            ))}
        </CardList>
    </AssetsModal>
);
