import { type EvmAssetDiff, type EvmAssetExposure } from '@suite-common/tx-simulation';
import { type Network } from '@suite-common/wallet-config';

import { EvmTxSimulationAssetRow } from './EvmTxSimulationAssetRow';
import { TxSimulationSummary } from './TxSimulationSummary';

type TxSimulationAssetProps = {
    assetDiff?: EvmAssetDiff;
    assetExposure?: EvmAssetExposure;
    network: Network;
};

export const EvmTxSimulationAsset = ({
    assetDiff,
    assetExposure,
    network,
}: TxSimulationAssetProps) => {
    const assetChange = assetDiff ?? assetExposure;
    const assetLogoProps = {
        asset: assetChange?.asset,
        assetType: assetChange?.asset_type,
        network,
    };

    return (
        <>
            {assetDiff?.in.map((inAmount, inIndex) => (
                <EvmTxSimulationAssetRow
                    key={`in-${inIndex}`}
                    {...assetLogoProps}
                    intent="brand"
                    fiatAmount={
                        inAmount.usd_price
                            ? { prefix: '+', value: inAmount.usd_price, currency: 'USD' }
                            : undefined
                    }
                    dataTestId={`@sign-message-modal/tx-simulation-in-${inIndex}`}
                >
                    <TxSimulationSummary amount={inAmount} assetDiff={assetDiff} />
                </EvmTxSimulationAssetRow>
            ))}
            {assetDiff?.out.map((outAmount, outIndex) => (
                <EvmTxSimulationAssetRow
                    key={`out-${outIndex}`}
                    {...assetLogoProps}
                    intent="critical"
                    fiatAmount={
                        outAmount.usd_price
                            ? { prefix: '-', value: outAmount.usd_price, currency: 'USD' }
                            : undefined
                    }
                    dataTestId={`@sign-message-modal/tx-simulation-out-${outIndex}`}
                >
                    <TxSimulationSummary amount={outAmount} assetDiff={assetDiff} />
                </EvmTxSimulationAssetRow>
            ))}
            {assetExposure?.spenders &&
                Object.values(assetExposure.spenders).map((spender, index) => (
                    <EvmTxSimulationAssetRow
                        key={`spender-${index}`}
                        {...assetLogoProps}
                        intent="neutral"
                        priority="secondary"
                        fiatAmount={
                            spender.exposure.usd_price
                                ? { value: spender.exposure.usd_price, currency: 'USD' }
                                : undefined
                        }
                        dataTestId={`@sign-message-modal/tx-simulation-spender-${index}`}
                    >
                        <TxSimulationSummary amount={spender} assetDiff={assetDiff} />
                    </EvmTxSimulationAssetRow>
                ))}
        </>
    );
};
