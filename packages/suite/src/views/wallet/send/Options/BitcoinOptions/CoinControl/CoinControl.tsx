import { COMPOSE_ERROR_TYPES } from '@suite-common/wallet-constants';
import { useServices } from '@trezor/dependency-injection';
import { injectGetCoinControlPicker } from '@trezor/network-module-suite-types';

import { Pagination } from '#src/components/wallet/Pagination';
import { TransactionTimestamp } from '#src/components/wallet/TransactionTimestamp';
import { UtxoAnonymity } from '#src/components/wallet/UtxoAnonymity';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';
import { selectAccountLabelsForSearch } from '#src/selectors/suite/selectAccountLabelsForSearch';

type CoinControlProps = {
    close: () => void;
};

export const CoinControl = ({ close }: CoinControlProps) => {
    // React Compiler: `getDefaultValue` reads the form imperatively, so a compiled render-time read
    // of it freezes as soon as its own identity is stable -- including the one inside the
    // `outputs.reduce` below, which runs during render. Remove once these reads move to `useWatch`
    // or out of render.
    'use no memo';

    const { getCoinControlPicker } = useServices(injectGetCoinControlPicker);
    const {
        account,
        formState: { errors },
        getDefaultValue,
        outputs,
        isLoading,
        utxoSelection,
    } = useSendFormContext();
    const { outputLabels } = useSelector(state => selectAccountLabelsForSearch(state, account));

    const CoinControlPicker = getCoinControlPicker(account.symbol);

    if (CoinControlPicker === null) return null;

    const totalOutputs = outputs.reduce(
        (total, _, index) => total + Number(getDefaultValue(`outputs.${index}.amount`, '')),
        0,
    );

    return (
        <CoinControlPicker
            networkSymbol={account.symbol}
            account={account}
            selection={utxoSelection}
            totalOutputs={totalOutputs}
            isLoading={isLoading}
            // relevant when input is a number, but there is an error, e.g. decimals in sats
            hasAmountError={!!errors.outputs?.some?.(error => error?.amount)}
            hasNotEnoughFundsSelectedError={
                !!errors.outputs?.some?.(
                    error => error?.amount?.type === COMPOSE_ERROR_TYPES.COIN_CONTROL,
                )
            }
            outputLabels={outputLabels}
            renderPagination={props => <Pagination {...props} />}
            renderTransactionTimestamp={transaction => (
                <TransactionTimestamp showDate transaction={transaction} />
            )}
            renderUtxoAnonymity={anonymity => <UtxoAnonymity anonymity={anonymity} />}
            onClose={close}
        />
    );
};
