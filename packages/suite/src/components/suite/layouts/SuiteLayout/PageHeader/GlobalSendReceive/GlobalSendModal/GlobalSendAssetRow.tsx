import { toTokenAddress } from '@suite-common/tokens';

import { AssetPickerAssetRow } from '#src/components/suite/asset-picker/components/AssetRow/AssetPickerAssetRow';
import { type AssetRowOption } from '#src/components/suite/asset-picker/types';

import { type GlobalSendTarget } from '../types';

type GlobalSendAssetRowProps = {
    item: AssetRowOption;
    onClick: (target: GlobalSendTarget) => void;
    isInsideGroup?: boolean;
};

export const GlobalSendAssetRow = ({
    item,
    onClick,
    isInsideGroup = false,
}: GlobalSendAssetRowProps) => {
    const { account } = item;
    const token = item.type === 'token' ? item.token : undefined;
    const tokenTestIdSuffix = token ? `/token/${token.symbol}` : '';
    const dataTestId = isInsideGroup
        ? undefined
        : `@asset-picker/send/option/${account.accountType}/${account.symbol}/${account.index}${tokenTestIdSuffix}`;

    return (
        <AssetPickerAssetRow
            item={item}
            isInsideGroup={isInsideGroup}
            data-testid={dataTestId}
            onClick={() =>
                onClick(
                    token
                        ? { account, contractAddress: toTokenAddress(token.contract) }
                        : { account },
                )
            }
        />
    );
};
