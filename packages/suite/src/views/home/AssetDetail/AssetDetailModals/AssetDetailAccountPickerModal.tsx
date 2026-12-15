import { type ReactElement } from 'react';

import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { CardList, Modal } from '@trezor/components';

import { AssetDetailAccountIdentity } from './AssetDetailAccountIdentity';
import { AssetDetailAssetDescription } from './AssetDetailAssetDescription';
import { ASSET_DETAIL_MODAL_MAX_HEIGHT } from './constants';

type AssetDetailAccountPickerModalProps = {
    assetKey: WalletAssetKey;
    heading: ReactElement;
    accounts: readonly Account[];
    onAccountClick: (account: Account) => void;
    onClose: () => void;
    'data-testid': string;
};

export const AssetDetailAccountPickerModal = ({
    assetKey,
    heading,
    accounts,
    onAccountClick,
    onClose,
    'data-testid': dataTestId,
}: AssetDetailAccountPickerModalProps) => (
    <Modal
        width={600}
        heading={heading}
        description={<AssetDetailAssetDescription assetKey={assetKey} />}
        onCancel={onClose}
        maxHeight={ASSET_DETAIL_MODAL_MAX_HEIGHT}
        data-testid={dataTestId}
    >
        <CardList>
            {accounts.map(account => (
                <CardList.Item key={account.key} onClick={() => onAccountClick(account)}>
                    <AssetDetailAccountIdentity
                        account={account}
                        data-testid={`${dataTestId}/${account.accountType}/${account.index}`}
                    />
                </CardList.Item>
            ))}
        </CardList>
    </Modal>
);
