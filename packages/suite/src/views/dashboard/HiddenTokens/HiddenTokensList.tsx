import { Translation } from '@suite/intl';
import { selectHasHiddenAssets } from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type AccountKey } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { useSelector } from '#src/hooks/suite/useSelector';
import { AssetRowsSkeleton } from '#src/views/home/HomeAssetsTable/AssetRowsSkeleton';
import { NoTokens } from '#src/views/wallet/tokens/common/NoTokens';

import { HiddenTokensCard } from './HiddenTokensCard';

type HiddenTokensListProps = {
    deviceKey: DeviceKey | undefined;
    accountKey?: AccountKey;
};

export const HiddenTokensList = ({ deviceKey, accountKey }: HiddenTokensListProps) => {
    const hasHiddenAssets = useSelector(state =>
        selectHasHiddenAssets(state, accountKey, deviceKey),
    );
    const { isDiscoveryRunning } = useDiscovery();

    if (!hasHiddenAssets && isDiscoveryRunning) {
        return <AssetRowsSkeleton data-testid="@hidden-tokens/loading" />;
    }

    if (!hasHiddenAssets) {
        return (
            <NoTokens
                title={<Translation id="TR_HIDDEN_TOKENS_EMPTY" />}
                data-testid="@hidden-tokens/empty"
            />
        );
    }

    return (
        <Column gap={16} data-testid="@hidden-tokens">
            <HiddenTokensCard
                deviceKey={deviceKey}
                heading={<Translation id="TR_HIDDEN_TOKENS" />}
                reason="hiddenByUser"
                accountKey={accountKey}
                data-testid="@hidden-tokens/hidden-by-user"
            />
            <HiddenTokensCard
                deviceKey={deviceKey}
                heading={<Translation id="TR_TOKEN_UNRECOGNIZED_BY_TREZOR" />}
                reason="unrecognized"
                accountKey={accountKey}
                data-testid="@hidden-tokens/unrecognized"
            />
        </Column>
    );
};
