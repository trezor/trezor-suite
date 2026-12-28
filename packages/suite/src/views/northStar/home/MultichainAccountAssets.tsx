import { MultichainAssetList } from '../common/MultichainAssetList';
import { type MultichainAssetKey } from '../multichainAccounts/multichainAccountTypes';

type MultichainAccountAssetsProps = {
    assetKeys: readonly MultichainAssetKey[];
};

/** The assets of an account opened in place on Home. */
export const MultichainAccountAssets = ({ assetKeys }: MultichainAccountAssetsProps) => (
    <MultichainAssetList
        assetKeys={assetKeys}
        isStaggered
        data-testid="@north-star/account-assets"
    />
);
