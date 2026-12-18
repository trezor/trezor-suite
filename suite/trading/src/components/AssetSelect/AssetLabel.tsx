import { AssetIcon, AssetSymbol } from '@suite/assets';
import { Row } from '@trezor/components';

import { type AssetSelectOption } from './assetSelectTypes';

type AssetLabelProps = Pick<AssetSelectOption, 'networkSymbol' | 'contractAddress'>;

export const AssetLabel = ({ networkSymbol, contractAddress }: AssetLabelProps) => (
    <Row gap={8} alignItems="center">
        <AssetIcon
            size={24}
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            showNetworkIcon
        />
        <span data-testid="@asset-picker/display-symbol">
            <AssetSymbol
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                isTruncated
            />
        </span>
    </Row>
);
