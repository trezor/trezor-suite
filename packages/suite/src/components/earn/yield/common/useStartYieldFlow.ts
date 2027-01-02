import { injectDesktopAnalytics } from '@suite/analytics';
import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import { events as sharedEvents } from '@suite-common/analytics';
import { selectSelectedDevice } from '@suite-common/device';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { EarnFlow, EarnProvider } from '@suite-common/suite-types';
import { getYieldVaultContractAddress, isYieldSupported } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useFirmwareUpgradeModal } from '#src/hooks/suite/useFirmwareUpgradeModal';
import { useSelector } from '#src/hooks/suite/useSelector';

import { type WrappedNativeFirmwareModal } from './useStartWrappedNativeFlow';
import { getEarnRouteParams } from '../../utils/getEarnRouteParams';
import { useReportYieldNavigation } from '../hooks/useReportYieldNavigation';

type YieldFlowOrigin = 'earn-dashboard' | 'vault-detail' | 'account-tokens' | 'account-defi-tokens';

type YieldFlowTarget = { account: Account; vault: YieldDtoV2 };

/** Starts a deposit to or a withdrawal from a vault, or asks for newer firmware where it cannot sign it. */
export const useStartYieldFlow = (from: YieldFlowOrigin) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const reportYieldNavigation = useReportYieldNavigation();
    const device = useSelector(selectSelectedDevice);
    const { isFirmwareModalOpen, openFirmwareModal, closeFirmwareModal, updateFirmware } =
        useFirmwareUpgradeModal();

    const checkFirmware = (flow: 'deposit' | 'withdraw', { account, vault }: YieldFlowTarget) => {
        const isSupported = isYieldSupported(device, {
            vaultToken: { networkSymbol: account.symbol, contractAddress: vault.token.address },
        });

        if (!isSupported) {
            analytics.report({
                type: sharedEvents[flow === 'deposit' ? 'yieldDepositEvent' : 'yieldWithdrawEvent']
                    .name,
                payload: {
                    action: 'continue',
                    type: 'firmware-upgrade-needed-modal',
                    networkSymbol: account.symbol,
                    vaultId: vault.id,
                },
            });
            openFirmwareModal();
        }

        return isSupported;
    };

    const startDeposit = ({ account, vault }: YieldFlowTarget) => {
        if (!checkFirmware('deposit', { account, vault })) return;

        reportYieldNavigation({
            action: 'continue',
            from,
            to: 'deposit-in-a-nutshell-modal',
            networkSymbol: account.symbol,
            vaultId: vault.id,
        });
        dispatch(
            openModal({
                type: 'earn-in-a-nutshell',
                flow: EarnFlow.Yield,
                provider: EarnProvider.Morpho,
                account,
                analyticsStep: 'earn-dashboard',
                yieldContext: {
                    id: vault.id,
                    vaultAddress: getYieldVaultContractAddress(vault) ?? undefined,
                    tokenContractAddress: vault.token.address ?? undefined,
                },
            }),
        );
    };

    const startWithdraw = ({ account, vault }: YieldFlowTarget) => {
        const vaultAddress = getYieldVaultContractAddress(vault);

        if (!vaultAddress || !checkFirmware('withdraw', { account, vault })) return;

        reportYieldNavigation({
            action: 'continue',
            from,
            to: 'withdraw-form',
            networkSymbol: account.symbol,
            vaultId: vault.id,
        });
        dispatch(
            gotoThunk({
                routeName: 'earn-yield-withdraw',
                params: getEarnRouteParams({ account, vaultAddress }),
            }),
        );
    };

    const firmwareModal: WrappedNativeFirmwareModal = {
        isOpen: isFirmwareModalOpen,
        onClose: closeFirmwareModal,
        onUpdate: updateFirmware,
    };

    return { startDeposit, startWithdraw, firmwareModal };
};
