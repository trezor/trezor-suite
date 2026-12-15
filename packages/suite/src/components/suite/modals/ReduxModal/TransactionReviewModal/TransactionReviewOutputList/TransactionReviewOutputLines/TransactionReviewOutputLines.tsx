import { useTranslation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { selectSelectedDevice } from '@suite-common/device';
import { selectAccounts } from '@suite-common/wallet-core';
import { findAccountsByAddress, isTestnet } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewOutputTitle } from './TransactionReviewOutputTitle';
import { getOutputLines } from './getOutputLines';
import { type TransactionReviewLinesOutput } from './transactionReviewLinesOutput';
import { type TransactionReviewOutputCommonProps } from '../TransactionReviewOutput';
import {
    type OutputElementLine,
    TransactionReviewOutputElement,
} from '../TransactionReviewOutputElement';

type TransactionReviewOutputLinesProps = TransactionReviewOutputCommonProps &
    TransactionReviewLinesOutput;

export const TransactionReviewOutputLines = (props: TransactionReviewOutputLinesProps) => {
    const {
        type,
        state,
        label,
        value,
        value2,
        token,
        account,
        stakeType,
        isRbf,
        isTrading,
        evmTxType,
        nativeToken,
        isTronStakeFreeze,
    } = props;
    const rewards = type === 'rewards' ? props.rewards : undefined;
    const { networkType, symbol } = account;
    const accounts = useSelector(selectAccounts);
    const device = useSelector(selectSelectedDevice);
    const locale = useSelector(selectLanguage);

    const { translationString } = useTranslation();
    const isFiatVisible =
        ['fee', 'amount', 'gas', 'fee-replace', 'reduce-output'].includes(type) &&
        !isTestnet(symbol) &&
        !nativeToken;

    const outputLines = getOutputLines({
        type,
        account,
        value: value ?? '',
        value2,
        label,
        stakeType,
        evmTxType,
        device,
        token,
        rewards,
        translationString,
        nativeToken,
        locale,
    }).map(line => {
        if (line.type === 'address') {
            const relevantAccounts = findAccountsByAddress(symbol, line.value, accounts);

            const type: OutputElementLine['type'] =
                isTrading || stakeType || relevantAccounts.length > 0 ? 'safe-address' : line.type;

            return {
                ...line,
                type,
            };
        }

        if (type === 'timebounds') {
            return {
                ...line,
                value: translationString('TIME_BOUNDS_IS_NOT_SET'),
            };
        }

        if (type === 'network') {
            return {
                ...line,
                value: translationString('TR_NETWORK_TESTNET'),
            };
        }

        if (type === 'destination-tag' && value === '') {
            return {
                ...line,
                value: translationString('DESTINATION_TAG_NOT_SET'),
            };
        }

        return line;
    });

    // Prevents double label when bumping stake type txs.
    const ignoredRbfTypes = ['address', 'regular_legacy'];
    if (isRbf && stakeType && ignoredRbfTypes.includes(type)) {
        return null;
    }

    return (
        <TransactionReviewOutputElement
            title={
                <TransactionReviewOutputTitle
                    type={type}
                    networkType={networkType}
                    value={value ?? ''}
                    isRbf={isRbf}
                    stakeType={stakeType}
                    evmTxType={evmTxType}
                    isTronStakeFreeze={isTronStakeFreeze}
                />
            }
            account={account}
            lines={outputLines}
            state={state}
            fiatVisible={isFiatVisible}
        />
    );
};
