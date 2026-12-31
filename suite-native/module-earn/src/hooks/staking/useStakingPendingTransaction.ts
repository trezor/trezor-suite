import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { CommonActions, useNavigation } from '@react-navigation/native';

import {
    type AccountsRootState,
    type FeesRootState,
    type TransactionsRootState,
    fetchAndUpdateAccountThunk,
    selectAccountNetworkSymbol,
    selectConvertedNetworkFeeInfo,
    selectTransactionByAccountKeyAndTxid,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    getPollIntervalMs,
    isPending as isTransactionDataPending,
} from '@suite-common/wallet-utils';
import {
    AppTabsRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
    type StakingPendingTxParams,
    TransactionDetailStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { type EarnFormDraftPrefix, type StakingPendingModal } from '../../types';
import { useEarnPendingTransactionSheet } from '../earn/useEarnPendingTransactionSheet';

type NavigationProps = StackNavigationProps<RootStackParamList, RootStackRoutes>;

type NavigateToPushedTransactionActionParams =
    RootStackParamList[RootStackRoutes.StakingTransactionComplete] & {
        failedTxid?: string;
        stakingManagementKey?: string;
    };

const navigateToPushedTransactionAction = ({
    accountKey,
    amountInBaseUnits,
    failedTxid,
    productId,
    stakeType,
    stakingManagementKey,
}: NavigateToPushedTransactionActionParams) =>
    CommonActions.reset({
        index: 2,
        routes: [
            {
                name: RootStackRoutes.AppTabs,
                params: { screen: AppTabsRoutes.EarnStack },
            },
            {
                // Its key keeps the open page mounted, so it can still announce an instant unstake.
                key: stakingManagementKey,
                name: RootStackRoutes.StakingManagement,
                params: { accountKey },
            },
            // A confirmed transaction can still have failed on-chain (e.g. reverted contract
            // call) — the complete screen would falsely report success, so show the detail.
            failedTxid
                ? {
                      name: RootStackRoutes.TransactionDetailStack,
                      params: {
                          screen: TransactionDetailStackRoutes.TransactionDetail,
                          params: {
                              accountKey,
                              txid: failedTxid,
                              closeActionType: 'close',
                          },
                      },
                  }
                : {
                      name: RootStackRoutes.StakingTransactionComplete,
                      params: { stakeType, accountKey, amountInBaseUnits, productId },
                  },
        ],
    });

type UseStakingPendingTransactionParams = {
    accountKey: AccountKey;
    pendingTransaction: StakingPendingTxParams | undefined;
    stakeType: EarnFormDraftPrefix;
};

type UseStakingPendingTransactionResult = {
    isSubmitted: boolean;
    isPending: boolean;
    pendingModal: StakingPendingModal | null;
};

export const useStakingPendingTransaction = ({
    accountKey,
    pendingTransaction,
    stakeType,
}: UseStakingPendingTransactionParams): UseStakingPendingTransactionResult => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProps>();

    const { txid, amountInBaseUnits, productId } = pendingTransaction ?? {};

    const networkSymbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );
    const transaction = useSelector((state: TransactionsRootState) =>
        txid ? selectTransactionByAccountKeyAndTxid(state, accountKey, txid) : null,
    );
    const feeInfo = useSelector((state: FeesRootState) =>
        networkSymbol ? selectConvertedNetworkFeeInfo(state, networkSymbol) : null,
    );

    // The placeholder the push added may not be in the store yet when the screen mounts, so a
    // missing transaction counts as pending until it has shown once. Gone after that, the refresh
    // found its deadline passed with nothing landed: the wait is over and the form opens again.
    const [seenTxid, setSeenTxid] = useState<string | undefined>(undefined);

    if (transaction !== null && txid !== undefined && seenTxid !== txid) {
        setSeenTxid(txid);
    }
    const hasTransactionGone = seenTxid === txid && transaction === null;

    const isTransactionConfirmed = !!transaction && !isTransactionDataPending(transaction);
    const isTransactionFailed = transaction?.type === 'failed';
    const isSubmitted = !!txid && !hasTransactionGone;
    const isPending = isSubmitted && !isTransactionConfirmed;
    const pollIntervalMs = getPollIntervalMs(feeInfo?.blockTime);

    useEffect(() => {
        if (!isPending) return undefined;

        const interval = setInterval(() => {
            dispatch(fetchAndUpdateAccountThunk({ accountKey }));
        }, pollIntervalMs);

        return () => clearInterval(interval);
    }, [accountKey, dispatch, isPending, pollIntervalMs]);

    useEffect(() => {
        if (!txid || amountInBaseUnits === undefined || !isTransactionConfirmed) return;

        navigation.dispatch(
            navigateToPushedTransactionAction({
                accountKey,
                amountInBaseUnits,
                failedTxid: isTransactionFailed ? txid : undefined,
                productId,
                stakeType,
                stakingManagementKey: navigation
                    .getState()
                    .routes.findLast(({ name }) => name === RootStackRoutes.StakingManagement)?.key,
            }),
        );
    }, [
        accountKey,
        amountInBaseUnits,
        isTransactionConfirmed,
        isTransactionFailed,
        navigation,
        productId,
        stakeType,
        txid,
    ]);

    const { pendingBottomSheetRef, isExploreDisabled, openInBlockchain } =
        useEarnPendingTransactionSheet({ accountKey, isPending, pendingTxid: txid });

    const pendingModal =
        isPending && pendingTransaction
            ? {
                  bottomSheetRef: pendingBottomSheetRef,
                  isExploreDisabled,
                  onExplorePress: openInBlockchain,
                  pendingTransaction,
              }
            : null;

    return { isSubmitted, isPending, pendingModal };
};
