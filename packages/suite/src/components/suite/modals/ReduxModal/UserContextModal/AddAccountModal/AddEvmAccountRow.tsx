import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { Button, Text, Tooltip } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EvmAccountCard } from '#src/components/suite/NetworkList/EvmAccountCard';

type AddEvmAccountRowProps = {
    networks: NetworkSymbol[];
    accountCount: number;
    canAddAddress: boolean;
    isPreviousAccountEmpty: boolean;
    enabledNetworks: NetworkSymbol[];
    onSettings?: (symbol: NetworkSymbol) => void;
    isLoading: boolean;
    isDisabled: boolean;
    onClick: () => void;
};

export const AddEvmAccountRow = ({
    networks,
    accountCount,
    canAddAddress,
    isPreviousAccountEmpty,
    enabledNetworks,
    onSettings,
    isLoading,
    isDisabled,
    onClick,
}: AddEvmAccountRowProps) => {
    const { isLocked } = useDevice();
    const isBusy = isDisabled || isLoading || isLocked(true);

    return (
        <EvmAccountCard
            networks={networks}
            enabledNetworks={enabledNetworks}
            onSettings={onSettings}
            isEnabled={canAddAddress}
            isDisabled={isBusy}
            showRepresentativeAssets={false}
        >
            {canAddAddress && !isLoading && (
                <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_ACCOUNT_COUNT" values={{ count: accountCount }} />
                </Text>
            )}
            <Tooltip
                content={
                    isPreviousAccountEmpty && (
                        <Translation id="MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT" />
                    )
                }
            >
                <Button
                    size="small"
                    intent="brand"
                    data-testid="@settings/wallet/network/evm/add-button"
                    isLoading={isLoading}
                    isDisabled={isBusy || isPreviousAccountEmpty}
                    onClick={onClick}
                >
                    <Translation id={canAddAddress ? 'TR_ADD' : 'TR_ENABLE'} />
                </Button>
            </Tooltip>
        </EvmAccountCard>
    );
};
