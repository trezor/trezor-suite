import { useCallback, useState } from 'react';

import { type AccountAssetSelection, useAccountAssetPickerSections } from '@suite/account';
import { AssetPickerEmpty, AssetPickerList, AssetSearch } from '@suite/assets';
import { Translation, useTranslation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { updateFiatRatesThunk } from '@suite-common/wallet-core';
import { type Timestamp } from '@suite-common/wallet-types';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { Box, Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

import { useBuildTokenOptions } from './hooks/useBuildTokenOptions';

const getTestId = ({ account, token }: AccountAssetSelection, isInGroup: boolean) => {
    if (isInGroup) return undefined;

    const prefix = `@asset-picker/send-token/option/${account.symbol}`;

    return token ? `${prefix}/${token.symbol}` : prefix;
};

type SelectTokenAssetModalProps = {
    onModalClose: () => void;
    outputId: number;
    tokenInputName: `outputs.${number}.token`;
};

export function SelectTokenAssetModal({
    onModalClose,
    outputId,
    tokenInputName,
}: SelectTokenAssetModalProps) {
    // React Compiler: `watch` keeps one identity for the form's whole life, so a compiled
    // render-time read of it freezes on the first render. Remove once these reads move to
    // `useWatch` or out of render.
    'use no memo';

    const {
        account,
        clearErrors,
        setAmount,
        getDefaultValue,
        toggleOption,
        composeTransaction,
        watch,
        setValue,
        resetDraft,
        setMax,
    } = useSendFormContext();

    const { translationString } = useTranslation();
    const { dispatch } = useServices(injectDispatch);

    const [search, setSearch] = useState('');

    const dataEnabled = getDefaultValue('options', []).includes('transactionData');

    const amountInputName = `outputs.${outputId}.amount` as const;
    const fiatInputName = `outputs.${outputId}.fiat` as const;
    const currencyInputName = `outputs.${outputId}.currency` as const;

    const currencyValue = watch(currencyInputName);

    const accounts = useBuildTokenOptions({ account });
    const sections = useAccountAssetPickerSections({
        accounts,
        search,
        hasAccountHeaders: false,
        shouldKeepNativeOnTokenMatch: true,
        getTestId,
    });

    const handleSelectChange = useCallback(
        async ({ token: newlySelectedToken }: AccountAssetSelection) => {
            resetDraft();

            setValue(tokenInputName, newlySelectedToken?.contract || null, {
                shouldDirty: true,
            });
            setValue(amountInputName, '', {
                shouldDirty: true,
            });
            setValue(fiatInputName, '', {
                shouldDirty: true,
            });

            const isSetMaxActive = getDefaultValue('setMaxOutputId') === outputId;

            if (isSetMaxActive) {
                setMax(outputId, isSetMaxActive);
            }

            onModalClose();

            await dispatch(
                updateFiatRatesThunk({
                    tickers: [
                        {
                            symbol: account.symbol,
                            tokenAddress: (newlySelectedToken?.contract || '') as TokenAddress,
                            protocols: newlySelectedToken?.protocols,
                        },
                    ],
                    baseCurrencyCode: currencyValue.value as BaseCurrencyCode,
                    rateType: 'current',
                    fetchAttemptTimestamp: Date.now() as Timestamp,
                }),
            );
            // Clear errors in Amount input.
            clearErrors(amountInputName);
            // Remove Amount if set max or ETH data options are enabled.
            if (isSetMaxActive || dataEnabled) setAmount(outputId, '');
            // Remove ETH data option.
            if (dataEnabled) toggleOption('transactionData');
            // Compose, which can be prevented by Amount re-validation above.
            composeTransaction(amountInputName);
        },
        [
            account.symbol,
            amountInputName,
            clearErrors,
            composeTransaction,
            currencyValue.value,
            dataEnabled,
            dispatch,
            fiatInputName,
            getDefaultValue,
            onModalClose,
            outputId,
            resetDraft,
            setAmount,
            setMax,
            setValue,
            toggleOption,
            tokenInputName,
        ],
    );

    return (
        <Modal
            width={600}
            padding={{ horizontal: 0, top: 16 }}
            heading={<Translation id="TR_SELECT_TOKEN" />}
            onCancel={onModalClose}
        >
            <Box padding={{ horizontal: 16, bottom: 8 }}>
                <AssetSearch
                    searchPlaceholder={translationString('TR_SEARCH_TOKEN_IN_SEND_FORM_MODAL')}
                    search={search}
                    setSearch={setSearch}
                    // eslint-disable-next-line jsx-a11y/no-autofocus
                    autoFocus
                />
            </Box>

            <AssetPickerList
                sections={sections}
                onSelect={handleSelectChange}
                resetScrollKey={search}
                emptyState={
                    <AssetPickerEmpty
                        heading={<Translation id="TR_TOKEN_NOT_FOUND" />}
                        description={
                            search ? <Translation id="TR_TOKEN_TRY_DIFFERENT_SEARCH" /> : undefined
                        }
                    />
                }
            />
        </Modal>
    );
}
