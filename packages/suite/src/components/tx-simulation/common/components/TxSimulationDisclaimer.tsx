import { TxSimulationBanner, type TxSimulationBannerProps } from '@suite/tx-simulation/src/common';
import {
    type NetworkTxSimulationResult,
    getSimulationErrorRiskLevel,
    getTxSimulationRiskSummary,
    isTxSimulationResultWithMethods,
} from '@suite-common/tx-simulation';

export type TxSimulationDisclaimerProps = {
    result: NetworkTxSimulationResult;
} & Pick<TxSimulationBannerProps, 'isAccepted' | 'onChange'>;

export function TxSimulationDisclaimer({
    result,
    isAccepted,
    onChange,
}: TxSimulationDisclaimerProps) {
    const { simulationFailure, validationRisk } = getTxSimulationRiskSummary(result);

    if (simulationFailure) {
        const isEvm = isTxSimulationResultWithMethods(
            ['ethereumSignTransaction', 'ethereumSignTypedData'],
            result,
        );

        return (
            <TxSimulationBanner
                type={isEvm ? getSimulationErrorRiskLevel(simulationFailure.error) : 'error'}
                title="TR_SIMULATION_ERROR"
                isAccepted={isAccepted}
                onChange={onChange}
            />
        );
    }

    switch (validationRisk?.riskLevel) {
        case 'Malicious':
            return (
                <TxSimulationBanner
                    type="error"
                    title="TR_SIMULATION_MALICIOUS"
                    description={validationRisk.description}
                    isAccepted={isAccepted}
                    onChange={onChange}
                />
            );
        case 'Warning':
            return (
                <TxSimulationBanner
                    type="warning"
                    title="TR_SIMULATION_WARNING"
                    description={validationRisk.description}
                    isAccepted={isAccepted}
                    onChange={onChange}
                />
            );

        default:
            return null;
    }
}
