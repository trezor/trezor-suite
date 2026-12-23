import {
    type MutableRefObject,
    type RefObject,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import type { TokenAddress } from '@suite-common/tokens';
import { type NetworkType } from '@suite-common/wallet-config';
import type { AccountKey, FeeLevelLabel, FormState } from '@suite-common/wallet-types';
import {
    BottomSheetModal,
    type BottomSheetModalRef,
    Box,
    Button,
    ScreenFooterGradient,
    SegmentedControl,
} from '@suite-native/atoms';
import { Form, useFormState, useWatch } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';
import type { GeneralPrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { CustomFeeTabContent } from './CustomFee/CustomFeeTabContent';
import { FeeDescriptionTranslation } from './FeeDescriptionTranslation';
import { FeeLabelTranslation } from './FeeLabelTranslation';
import { FeeOptionsList } from './FeeOptionList/FeeOptionsList';
import { TronFeeLimitContent } from './TronFeeLimitContent';
import { type FeesFormType, type FeesFormValues } from '../../feesFormSchema';
import { type CustomFeeParams } from '../../hooks';
import { type CustomFeeLevelBuilder } from '../../hooks/fees/useCustomFee';

type TabValue = 'standard' | 'custom';

type FeesBottomSheetProps = {
    ref: BottomSheetModalRef;
    form: FeesFormType;
    accountKey: AccountKey;
    feeLevels: GeneralPrecomposedLevels;
    symbol: NetworkSymbol;
    networkType: NetworkType;
    tokenContract?: TokenAddress;
    areFeesLoading: boolean;
    isSubmittable: boolean;
    formDraft: FormState | null | undefined;
    getCustomFeeLevel?: CustomFeeLevelBuilder;
    snapshotRef: RefObject<FeesFormValues | undefined>;
    confirmedRef: MutableRefObject<boolean>;
    onConfirm: (feeLevel: FeeLevelLabel, customParams?: CustomFeeParams) => void | Promise<void>;
    closeModal: () => void;
};

const TAB_OPTIONS: Array<{ label: React.ReactNode; value: TabValue }> = [
    {
        label: <Translation id="transactionManagement.fees.tabs.standard" />,
        value: 'standard',
    },
    {
        label: <Translation id="transactionManagement.fees.tabs.custom" />,
        value: 'custom',
    },
];

const feeLevelToTab = (feeLevel: string): TabValue =>
    feeLevel === 'custom' ? 'custom' : 'standard';

export const FeesBottomSheet = ({
    ref,
    form,
    accountKey,
    feeLevels,
    symbol,
    networkType,
    tokenContract,
    areFeesLoading,
    isSubmittable: standardIsSubmittable,
    formDraft,
    getCustomFeeLevel,
    snapshotRef,
    confirmedRef,
    onConfirm,
    closeModal,
}: FeesBottomSheetProps) => {
    const isTrc20 = networkType === 'tron' && tokenContract !== undefined;
    const showCustomTab = networkType !== 'solana' && !isTrc20;

    const selectedFeeLevel = useWatch({ control: form.control, name: 'feeLevel' });
    const [activeTab, setActiveTab] = useState<TabValue>(() =>
        showCustomTab ? feeLevelToTab(selectedFeeLevel) : 'standard',
    );
    useEffect(() => {
        setActiveTab(showCustomTab ? feeLevelToTab(selectedFeeLevel) : 'standard');
    }, [selectedFeeLevel, showCustomTab]);
    const [customFeeLevels, setCustomFeeLevels] = useState<GeneralPrecomposedLevels>();
    const [customIsSubmittable, setCustomIsSubmittable] = useState(false);

    const standardFeeRef = useRef(selectedFeeLevel === 'custom' ? 'normal' : selectedFeeLevel);
    const handleTabChange = (tab: TabValue) => {
        const selectedFee = form.getValues('feeLevel');
        if (tab === 'custom') {
            if (selectedFee !== 'custom') standardFeeRef.current = selectedFee;
            form.setValue('feeLevel', 'custom', { shouldDirty: true, shouldValidate: true });
        } else if (selectedFee === 'custom') {
            form.setValue('feeLevel', standardFeeRef.current, {
                shouldDirty: true,
                shouldValidate: true,
            });
        }
        setActiveTab(tab);
    };

    const { getValues } = form;
    const { isDirty } = useFormState({ control: form.control });

    const tabIsSubmittable = activeTab === 'custom' ? customIsSubmittable : standardIsSubmittable;
    const currentIsSubmittable = isTrc20 ? customIsSubmittable : tabIsSubmittable;

    const isConfirmVisible = isDirty && currentIsSubmittable && !areFeesLoading;

    const handleConfirm = useCallback(() => {
        if (areFeesLoading) return;

        confirmedRef.current = true;
        const values = getValues();

        if (isTrc20) {
            onConfirm('custom', {
                customFeeLimit: values.customFeeLimit,
            });
        } else if (activeTab === 'custom') {
            form.setValue('feeLevel', 'custom');
            onConfirm('custom', {
                customFeeLevels,
                customFeePerUnit: values.customFeePerUnit,
                customFeeLimit: values.customFeeLimit,
                customMaxFeePerGas: values.customMaxFeePerGas,
                customMaxPriorityFeePerGas: values.customMaxPriorityFeePerGas,
            });
        } else {
            onConfirm(values.feeLevel);
        }

        closeModal();
    }, [
        areFeesLoading,
        isTrc20,
        activeTab,
        confirmedRef,
        form,
        getValues,
        onConfirm,
        closeModal,
        customFeeLevels,
    ]);

    const handleDismiss = useCallback(() => {
        if (confirmedRef.current) {
            return;
        }

        if (showCustomTab && snapshotRef.current?.feeLevel) {
            setActiveTab(feeLevelToTab(snapshotRef.current?.feeLevel));
        }

        form.reset(snapshotRef.current);
    }, [confirmedRef, form, snapshotRef, showCustomTab]);

    const confirmButtonTranslationId =
        isTrc20 || activeTab === 'custom'
            ? 'transactionManagement.fees.custom.bottomSheet.confirmButton'
            : 'transactionManagement.fees.confirmButton';

    return (
        <BottomSheetModal
            ref={ref}
            onClose={handleDismiss}
            onDismiss={handleDismiss}
            title={
                <FeeLabelTranslation networkType={networkType} supportsAdjustableFees={isTrc20} />
            }
            subtitle={<FeeDescriptionTranslation networkType={networkType} />}
            isCloseDisplayed
            bottomSheetCustomProps={{
                enableDynamicSizing: false,
                snapPoints: ['95%'],
            }}
            footer={
                isConfirmVisible && (
                    <>
                        <ScreenFooterGradient />
                        <Box marginHorizontal="sp16" marginBottom="sp16">
                            <Button onPress={handleConfirm}>
                                <Translation id={confirmButtonTranslationId} />
                            </Button>
                        </Box>
                    </>
                )
            }
            testID="@transactionManagement/fees-bottom-sheet"
        >
            <Form form={form}>
                {showCustomTab && (
                    <Box marginBottom="sp16">
                        <SegmentedControl
                            isCompact
                            options={TAB_OPTIONS}
                            selectedValue={activeTab}
                            onValueChange={handleTabChange}
                            testID="@transactionManagement/fees-tabs"
                        />
                    </Box>
                )}
                {isTrc20 && <TronFeeLimitContent onSubmittableChange={setCustomIsSubmittable} />}
                {!isTrc20 && activeTab === 'standard' && (
                    <FeeOptionsList
                        feeLevels={feeLevels}
                        symbol={symbol}
                        estimatedFeeLimit={
                            formDraft?.estimatedFeeLimit ||
                            (formDraft?.selectedFee !== 'custom' ? formDraft?.feeLimit : undefined)
                        }
                        isLoading={areFeesLoading}
                    />
                )}
                {!isTrc20 && activeTab === 'custom' && (
                    <CustomFeeTabContent
                        accountKey={accountKey}
                        symbol={symbol}
                        formDraft={formDraft}
                        getCustomFeeLevel={getCustomFeeLevel}
                        onSubmittableChange={setCustomIsSubmittable}
                        onFeeLevelsChange={setCustomFeeLevels}
                    />
                )}
            </Form>
        </BottomSheetModal>
    );
};
