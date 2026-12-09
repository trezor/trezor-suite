import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { Banner } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type AssetDetailImportedBannerProps = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

export const AssetDetailImportedBanner = ({
    networkSymbol,
    contractAddress,
}: AssetDetailImportedBannerProps) => (
    <Banner
        intent="info"
        data-testid="@asset-detail/imported-account-banner"
        description={
            <Translation
                id="TR_ASSET_DETAIL_IMPORTED_ACCOUNT"
                values={{
                    asset: (
                        <AssetSymbol
                            networkSymbol={networkSymbol}
                            contractAddress={contractAddress}
                            isTruncated
                        />
                    ),
                }}
            />
        }
    />
);
