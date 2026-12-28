import { exhaustive } from '@trezor/type-utils';

import { AccountDetailsPanel } from '../details/AccountDetailsPanel';
import { AssetDetailsPanel } from '../details/AssetDetailsPanel';
import { type SidePanelContent as SidePanelContentType } from '../state/northStarSlice';
import { TransactionPanel } from '../transaction/TransactionPanel';

type SidePanelContentProps = {
    content: SidePanelContentType;
    onClose: () => void;
};

/** What the panel shows. A transaction and details share it, so one replaces the other. */
export const SidePanelContent = ({ content, onClose }: SidePanelContentProps) => {
    switch (content.kind) {
        case 'transaction':
            return (
                <TransactionPanel
                    key={`${content.accountKey}-${content.txid}`}
                    accountKey={content.accountKey}
                    txid={content.txid}
                    onClose={onClose}
                />
            );
        case 'account-details':
            return (
                <AccountDetailsPanel
                    multichainAccountId={content.multichainAccountId}
                    networkSymbol={content.networkSymbol}
                    onClose={onClose}
                />
            );
        case 'asset-details':
            return (
                <AssetDetailsPanel
                    multichainAssetKey={content.multichainAssetKey}
                    networkSymbol={content.networkSymbol}
                    onClose={onClose}
                />
            );
        default:
            return exhaustive(content);
    }
};
