import { selectIsLegacyLabelingVisible, selectLabelingDataForAccount } from '@suite/metadata';
import { selectIsSuiteSyncEnabled, selectSuiteSyncOutputLabels } from '@suite-common/suite-sync';
import { type SuiteSyncOutput } from '@suite-common/suite-sync-storage';
import { type AccountKey, type TxTargetId } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type UseOutputLabelParams = {
    accountKey: AccountKey;
    txid: string;
    deviceStaticSessionId: StaticSessionId;
    targetId: TxTargetId;
};

/**
 * The label the user gave one output of a transaction, from Suite Sync or from the legacy
 * labeling. The list row and the detail of a transaction both read it here.
 */
export const useOutputLabel = ({
    accountKey,
    txid,
    deviceStaticSessionId,
    targetId,
}: UseOutputLabelParams) => {
    const accountMetadata = useSelector(state => selectLabelingDataForAccount(state, accountKey));
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);
    const isLegacyLabelingVisible = useSelector(selectIsLegacyLabelingVisible);
    const suiteSyncOutputLabels = useSelector(state =>
        isSuiteSyncEnabled
            ? selectSuiteSyncOutputLabels(state, deviceStaticSessionId)
            : returnStableArrayIfEmpty<SuiteSyncOutput>(),
    );

    const legacyLabel = accountMetadata?.outputLabels?.[txid]?.[`${targetId}`];

    return (
        suiteSyncOutputLabels.find(output => output.txId === txid && output.txTargetId === targetId)
            ?.label ?? (isLegacyLabelingVisible ? legacyLabel : undefined)
    );
};
