import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { FormattedCryptoAmount, useBitcoinAmountUnit } from '@suite/amount';
import { selectEffectiveTargetAnonymityByAccountKey } from '@suite/coinjoin';
import { Translation } from '@suite/intl';
import { getTxsPerPage } from '@suite-common/suite-utils';
import { filterAndCategorizeUtxos } from '@suite-common/transaction-search';
import { getNetwork } from '@suite-common/wallet-config';
import { fetchUtxoTransactionsForAccountThunk } from '@suite-common/wallet-core';
import { convertAmountUnitsToSubunits, formatNetworkAmount } from '@suite-common/wallet-utils';
import {
    Banner,
    Card,
    Checkbox,
    Column,
    Divider,
    Icon,
    Paragraph,
    Row,
    Switch,
    Text,
} from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretUpIcon, InfoIcon, ShieldCheckIcon, ShieldWarningIcon } from '@trezor/icons';
import { type BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import { type CoinControlPickerProps } from '@trezor/network-module-suite-types';
import { injectDispatch } from '@trezor/redux-utils';

import { UtxoSearch } from './UtxoSearch';
import { UtxoSelectionList } from './UtxoSelectionList';
import { UtxoSortingSelect } from './UtxoSortingSelect';

export const CoinControlPicker = ({
    account,
    selection,
    totalOutputs,
    isLoading,
    hasAmountError,
    hasNotEnoughFundsSelectedError,
    outputLabels,
    renderPagination,
    renderTransactionTimestamp,
    renderUtxoAnonymity,
    onClose,
}: CoinControlPickerProps<BitcoinNetworkSymbol>) => {
    const [currentPage, setSelectedPage] = useState(1);
    const [searchQuery, setSearchQuery] = useState('');
    const {
        allUtxosSelected,
        composedInputs,
        dustUtxos,
        isCoinControlEnabled,
        lowAnonymityUtxos,
        selectedUtxos,
        spendableUtxos,
        toggleCheckAllUtxos,
        toggleCoinControl,
    } = selection;
    const targetAnonymity = useSelector(
        (state: Parameters<typeof selectEffectiveTargetAnonymityByAccountKey>[0]) =>
            selectEffectiveTargetAnonymityByAccountKey(state, account.key),
    );
    const { dispatch } = useServices(injectDispatch);

    const { shouldSendInSats } = useBitcoinAmountUnit(account.symbol);

    const getTotal = (amounts: number[]) =>
        amounts.reduce((previous, current) => previous + current, 0);
    const getFormattedAmount = (amount: number) =>
        formatNetworkAmount(amount.toString(), account.symbol);

    // calculate and format amounts
    const inputs = isCoinControlEnabled ? selectedUtxos : composedInputs;
    const totalInputs = getTotal(inputs.map(input => Number(input.amount)));
    const totalOutputsInSats = shouldSendInSats
        ? totalOutputs
        : Number(
              convertAmountUnitsToSubunits(
                  totalOutputs.toString(),
                  getNetwork(account.symbol).decimals,
              ),
          );
    const missingToInput = totalOutputsInSats - totalInputs;
    const isMissingToAmount = missingToInput > 0; // relevant when the amount field is not validated, e.g. there is an error in the address
    const missingAmountTooBig = missingToInput > Number.MAX_SAFE_INTEGER;
    const isMissingVisible =
        isCoinControlEnabled &&
        !isLoading &&
        !missingAmountTooBig &&
        !(hasAmountError && !hasNotEnoughFundsSelectedError) &&
        (isMissingToAmount || hasNotEnoughFundsSelectedError);
    const missingToInputId = isMissingToAmount ? 'TR_MISSING_TO_INPUT' : 'TR_MISSING_TO_FEE';
    const formattedTotal = getFormattedAmount(totalInputs);
    const formattedMissing = isMissingVisible ? getFormattedAmount(missingToInput) : ''; // set to empty string when hidden to avoid affecting the layout

    // Filter UTXOs based on searchQuery
    const { filteredUtxos, filteredSpendableUtxos, filteredLowAnonymityUtxos, filteredDustUtxos } =
        filterAndCategorizeUtxos({
            searchQuery,
            utxos: account.utxo || [],
            spendableUtxos,
            lowAnonymityUtxos,
            dustUtxos,
            outputLabels,
        });

    // pagination
    const totalItems = filteredUtxos.length;
    const utxosPerPage = getTxsPerPage(account.networkType);
    const showPagination = totalItems > utxosPerPage;

    // UTXOs and categories displayed on page
    let previousItemsLength = 0;
    const paginatedCategories = [
        filteredSpendableUtxos,
        filteredLowAnonymityUtxos,
        filteredDustUtxos,
    ].map(utxoCategory => {
        const lastIndexOnPage = currentPage * utxosPerPage - previousItemsLength;
        previousItemsLength += utxoCategory.length;

        // avoid negative values which may cause unintended results
        return utxoCategory.slice(
            Math.max(0, lastIndexOnPage - utxosPerPage),
            Math.max(0, lastIndexOnPage),
        );
    });
    const spendableUtxosOnPage = paginatedCategories[0] ?? [];
    const lowAnonymityUtxosOnPage = paginatedCategories[1] ?? [];
    const dustUtxosOnPage = paginatedCategories[2] ?? [];
    // Private / not private categories mean something only where coins are held back.
    const shouldShowAnonymityCategories = !!targetAnonymity && targetAnonymity > 1;
    const hasEligibleUtxos = spendableUtxos.length + lowAnonymityUtxos.length > 0;

    // fetch all transactions so that we can show a transaction timestamp for each UTXO
    useEffect(() => {
        const promise = dispatch(
            fetchUtxoTransactionsForAccountThunk({
                accountKey: account.key,
            }),
        );

        return () => {
            promise.abort();
        };
    }, [account, dispatch]);

    const missingToInputValues = {
        amount: <FormattedCryptoAmount value={formattedMissing} networkSymbol={account.symbol} />,
    };

    const handleAllUtxosSelected = () => {
        setSearchQuery('');
        setSelectedPage(1);
        toggleCheckAllUtxos();
    };

    return (
        <Card paddingType="large">
            <Column gap={16}>
                <Row justifyContent="space-between">
                    <Translation id="TR_COIN_CONTROL" />
                    <Row gap={16}>
                        <Switch isChecked={!!isCoinControlEnabled} onChange={toggleCoinControl} />
                        <Icon size={24} as={CaretUpIcon} onClick={onClose} />
                    </Row>
                </Row>

                <Row justifyContent="space-between" margin={{ top: 24 }}>
                    <Checkbox
                        isChecked={allUtxosSelected}
                        isDisabled={!hasEligibleUtxos}
                        onChange={handleAllUtxosSelected}
                    >
                        <Text intent="neutral" priority="secondary">
                            <Translation id="TR_SELECTED" values={{ amount: inputs.length }} />
                        </Text>
                    </Checkbox>

                    <Text intent="neutral" priority="secondary">
                        <FormattedCryptoAmount
                            value={formattedTotal}
                            networkSymbol={account.symbol}
                        />
                    </Text>
                </Row>

                {isMissingVisible && (
                    <Banner
                        icon
                        description={
                            <Paragraph>
                                <Translation id={missingToInputId} values={missingToInputValues} />
                            </Paragraph>
                        }
                    />
                )}

                <Divider margin={0} />

                {hasEligibleUtxos && (
                    <Row gap={12}>
                        <UtxoSearch
                            searchQuery={searchQuery}
                            setSearch={setSearchQuery}
                            setSelectedPage={setSelectedPage}
                        />
                        <UtxoSortingSelect
                            utxoSorting={selection.utxoSorting}
                            selectUtxoSorting={selection.selectUtxoSorting}
                        />
                    </Row>
                )}
                {!!spendableUtxosOnPage.length && (
                    <UtxoSelectionList
                        account={account}
                        selection={selection}
                        renderTransactionTimestamp={renderTransactionTimestamp}
                        renderUtxoAnonymity={renderUtxoAnonymity}
                        withHeader={shouldShowAnonymityCategories}
                        heading={<Translation id="TR_PRIVATE" />}
                        description={
                            <Translation id="TR_PRIVATE_DESCRIPTION" values={{ targetAnonymity }} />
                        }
                        icon={ShieldCheckIcon}
                        iconIntent="brand"
                        utxos={spendableUtxosOnPage}
                    />
                )}
                {!!lowAnonymityUtxosOnPage.length && (
                    <UtxoSelectionList
                        account={account}
                        selection={selection}
                        renderTransactionTimestamp={renderTransactionTimestamp}
                        renderUtxoAnonymity={renderUtxoAnonymity}
                        withHeader
                        heading={<Translation id="TR_NOT_PRIVATE" />}
                        description={
                            <Translation
                                id="TR_NOT_PRIVATE_DESCRIPTION"
                                values={{ targetAnonymity }}
                            />
                        }
                        icon={ShieldWarningIcon}
                        iconIntent="warning"
                        utxos={lowAnonymityUtxosOnPage}
                    />
                )}
                {!hasEligibleUtxos && (
                    <>
                        <Paragraph>
                            <Translation id="TR_NO_SPENDABLE_UTXOS" />
                        </Paragraph>
                        {!!dustUtxosOnPage.length && <Divider margin={0} />}
                    </>
                )}
                {!!dustUtxosOnPage.length && (
                    <UtxoSelectionList
                        account={account}
                        selection={selection}
                        renderTransactionTimestamp={renderTransactionTimestamp}
                        renderUtxoAnonymity={renderUtxoAnonymity}
                        withHeader
                        heading={<Translation id="TR_DUST" />}
                        description={<Translation id="TR_DUST_DESCRIPTION" />}
                        icon={InfoIcon}
                        iconIntent="neutral"
                        utxos={dustUtxosOnPage}
                    />
                )}
                {showPagination &&
                    renderPagination({
                        currentPage,
                        totalItems,
                        perPage: utxosPerPage,
                        onPageSelected: setSelectedPage,
                    })}
            </Column>
        </Card>
    );
};
