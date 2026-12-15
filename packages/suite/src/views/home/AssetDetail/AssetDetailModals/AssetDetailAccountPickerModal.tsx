import { type ReactElement } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { CardList } from '@trezor/components';

import { AssetsModal } from '#src/components/suite/asset-picker/components/AssetsModal/AssetsModal';

import { AssetDetailAccountIdentity } from './AssetDetailAccountIdentity';
import { AssetDetailAssetDescription } from './AssetDetailAssetDescription';
import { ASSET_DETAIL_MODAL_MAX_HEIGHT } from './constants';

type AssetDetailAccountPickerModalProps = {
    assetKey: WalletAssetKey;
    deviceKey: DeviceKey | undefined;
    heading: ReactElement;
    accounts: readonly Account[];
    onAccountClick: (account: Account) => void;
    onClose: () => void;
    'data-testid': string;
};

export const AssetDetailAccountPickerModal = ({
    assetKey,
    deviceKey,
    heading,
    accounts,
    onAccountClick,
    onClose,
    'data-testid': dataTestId,
}: AssetDetailAccountPickerModalProps) => (
    <AssetsModal
        heading={heading}
        description={<AssetDetailAssetDescription assetKey={assetKey} deviceKey={deviceKey} />}
        onClose={onClose}
        maxHeight={ASSET_DETAIL_MODAL_MAX_HEIGHT}
        padding={16}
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
    </AssetsModal>
);
