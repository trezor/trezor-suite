import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { selectSelectedDevice } from '@suite-common/device';
import {
    type TransactionReviewTotal,
    type TransactionReviewTotalLine,
    getTransactionReviewTotal,
} from '@suite-common/transaction-review';
import {
    type Account,
    type FormState,
    type StakeFormState,
    type StakeType,
} from '@suite-common/wallet-types';
import { isTestnet } from '@suite-common/wallet-utils';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import {
    type OutputElementLine,
    TransactionReviewOutputElement,
    type TransactionReviewOutputElementProps,
} from './TransactionReviewOutputElement';

const TITLES: Record<TransactionReviewTotal['title'], TranslationKey> = {
    networkFee: 'TR_NETWORK_FEE',
    summary: 'TR_SUMMARY',
    totalIncludingFee: 'TR_TOTAL_INCLUDING_FEE',
};

const AMOUNT_LABELS: Record<
    Exclude<TransactionReviewTotalLine['kind'], 'tronResource'>,
    TranslationKey
> = {
    amount: 'AMOUNT',
    totalAmount: 'TR_TOTAL_AMOUNT',
    total: 'TR_TOTAL',
    fee: 'TR_TX_FEE',
    maxFee: 'MAX_FEE',
    includingFee: 'TR_INCLUDING_FEE',
    feeIncludingRent: 'TR_TX_FEE_INCLUDING_RENT',
};

export type TransactionReviewTotalOutputProps = {
    state: TransactionReviewOutputElementProps['state'];
    precomposedTx: GeneralPrecomposedTransactionFinal;
    precomposedForm: FormState | StakeFormState;
    account: Account;
    isRbf: boolean;
    stakeType?: StakeType;
};

export const TransactionReviewTotalOutput = ({
    account,
    state,
    precomposedTx,
    precomposedForm,
    stakeType,
    isRbf,
}: TransactionReviewTotalOutputProps) => {
    const device = useSelector(selectSelectedDevice);
    const { translationString } = useTranslation();

    if (!device) {
        return null;
    }

    const { title, lines } = getTransactionReviewTotal({
        account,
        device,
        precomposedTx,
        precomposedForm,
        isRbfAction: isRbf,
        stakeType,
    });

    const outputLines = lines.map((line): OutputElementLine => {
        if (line.kind === 'tronResource') {
            return {
                id: line.id,
                label: <Translation id="TR_TRON_RESOURCE" />,
                value: translationString(
                    line.resource === 'energy' ? 'TR_TRON_ENERGY' : 'TR_TRON_BANDWIDTH',
                ),
                type: 'default',
            };
        }

        return {
            id: line.id,
            label: <Translation id={AMOUNT_LABELS[line.kind]} />,
            value: line.value,
            token: line.token,
            type: 'amount',
        };
    });

    return (
        <TransactionReviewOutputElement
            title={<Translation id={TITLES[title]} />}
            account={account}
            lines={outputLines}
            state={state}
            fiatVisible={!isTestnet(account.symbol) && account.accountType !== 'placeholder'}
        />
    );
};
