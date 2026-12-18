import { selectEffectiveTargetAnonymityByAccountKey } from '@suite/coinjoin';
import { selectLanguage } from '@suite/settings';
import { selectAccountTransactions } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectGetCoinControlPicker } from '@trezor/network-module-suite-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';
import { selectAccountLabelsForSearch } from '#src/selectors/suite/selectAccountLabelsForSearch';

type CoinControlProps = {
    close: () => void;
};

export const CoinControl = ({ close }: CoinControlProps) => {
    // React Compiler: `getDefaultValue` reads the form imperatively, so a compiled render-time read
    // of it freezes as soon as its own identity is stable -- including the one inside the
    // `outputs.map` below, which runs during render. Remove once these reads move to `useWatch`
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
    const transactions = useSelector(state => selectAccountTransactions(state, account.key));
    const targetAnonymity = useSelector(state =>
        selectEffectiveTargetAnonymityByAccountKey(state, account.key),
    );
    const locale = useSelector(selectLanguage);

    const CoinControlPicker = getCoinControlPicker(account.symbol);

    if (CoinControlPicker === null) return null;

    return (
        <CoinControlPicker
            networkSymbol={account.symbol}
            account={account}
            selection={utxoSelection}
            outputAmounts={outputs.map((_, index) =>
                getDefaultValue(`outputs.${index}.amount`, ''),
            )}
            outputAmountErrorTypes={outputs.map(
                (_, index) => errors.outputs?.[index]?.amount?.type,
            )}
            isLoading={isLoading}
            outputLabels={outputLabels}
            transactions={transactions}
            targetAnonymity={targetAnonymity}
            locale={locale}
            onClose={close}
        />
    );
};
