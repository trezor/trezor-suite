import { useMemo } from 'react';

import { type UserContextModalType } from '@suite/modal';
import { composeStablecoinYieldTxSimulationAction } from '@suite-common/earn-stablecoin';
import { selectAccountByKey } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnTxSimulationModalInner } from './EarnTxSimulationModalInner';

type EarnTxSimulationModalProps = Pick<
    UserContextModalType<'earn-tx-simulation'>,
    'data' | 'decision'
> & {
    closeModal: () => void;
};

export function EarnTxSimulationModal({ data, decision, closeModal }: EarnTxSimulationModalProps) {
    const parsedData = useMemo(
        () => composeStablecoinYieldTxSimulationAction(data, globalThis.location.origin),
        [data],
    );
    const account = useSelector(state =>
        parsedData ? selectAccountByKey(state, parsedData.accountKey) : null,
    );

    if (!parsedData || !account) return null;

    return (
        <EarnTxSimulationModalInner
            account={account}
            action={parsedData.action}
            isGasLimitFinal={parsedData.isGasLimitFinal}
            decision={decision}
            closeModal={closeModal}
        />
    );
}
