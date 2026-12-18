import { Translation } from '@suite/intl';
import { useHasSufficientFundsForGas } from '@suite-common/tx-simulation';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { Banner } from '@trezor/components';
import { type PrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

interface EvmInsufficientGasWarningProps {
    composedLevel: PrecomposedTransaction | undefined;
    accountBalance: string;
    networkSymbol: NetworkSymbol;
}

export function EvmInsufficientGasWarning({
    composedLevel,
    accountBalance,
    networkSymbol,
}: EvmInsufficientGasWarningProps) {
    const fee = composedLevel?.type === 'final' ? composedLevel.fee : undefined;
    const hasSufficientFunds = useHasSufficientFundsForGas(fee, accountBalance);

    if (hasSufficientFunds) return null;

    return (
        <Banner
            intent="warning"
            icon
            data-testid="@tx-simulation-modal/insufficient-gas-banner"
            title={
                <Translation
                    id="AMOUNT_NOT_ENOUGH_CURRENCY_FEE"
                    values={{
                        networkDisplaySymbol: getNetworkDisplaySymbol(networkSymbol),
                    }}
                />
            }
        />
    );
}
