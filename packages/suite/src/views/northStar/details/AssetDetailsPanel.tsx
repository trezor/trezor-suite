import { type NetworkSymbol } from '@trezor/network-module-types';

import { type MultichainAssetKey } from '../multichainAccounts/multichainAccountTypes';
import { SidePanelFrame } from '../sidePanel/SidePanelFrame';

type AssetDetailsPanelProps = {
    multichainAssetKey: MultichainAssetKey;
    networkSymbol?: NetworkSymbol;
    onClose: () => void;
};

export const AssetDetailsPanel = ({ onClose }: AssetDetailsPanelProps) => (
    <SidePanelFrame title="Asset details" onClose={onClose}>
        {null}
    </SidePanelFrame>
);
