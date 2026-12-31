import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { type YieldFlowCompleteValue } from '@suite-common/wallet-core';
import { Divider, Row, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnYieldApyTooltip } from '#src/components/earn/dashboard/yield/EarnYieldApyTooltip';
import { useSelector } from '#src/hooks/suite/useSelector';

import { YieldFlowComplete } from './YieldFlowComplete';
import { YieldFlowTransferRow } from './YieldFlowTransferRow';

type YieldFlowCompleteDepositProps = {
    input: YieldFlowCompleteValue;
    output: YieldFlowCompleteValue;
    apy?: number | null;
    vault: YieldDtoV2;
    networkSymbol: NetworkSymbol;
};

export const YieldFlowCompleteDeposit = ({
    input,
    output,
    apy,
    vault,
    networkSymbol,
}: YieldFlowCompleteDepositProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    return (
        <YieldFlowComplete
            type="deposit"
            heading={<Translation id="TR_EARN_YIELD_DEPOSIT_COMPLETE" />}
            description={
                !isRegionRestricted && (
                    <Translation id="TR_EARN_YIELD_DEPOSIT_COMPLETE_DESCRIPTION" />
                )
            }
            feedbackContext={{ feature: 'yield', vaultId: vault.id }}
        >
            {!isRegionRestricted && (
                <>
                    <Row
                        justifyContent="space-between"
                        alignItems="center"
                        padding={{ vertical: 16, horizontal: 20 }}
                    >
                        <Text typographyStyle="body-md">
                            <Translation id="TR_EARN_DASHBOARD_TABLE_APY" />
                        </Text>
                        <Text typographyStyle="body-md-strong">
                            <EarnYieldApyTooltip
                                vault={vault}
                                apyPercentage={apy ?? null}
                                networkSymbol={networkSymbol}
                            />
                        </Text>
                    </Row>
                    <Divider color="borderNeutral" margin={0} />
                </>
            )}
            <YieldFlowTransferRow
                inputLabelId="TR_EARN_YIELD_DEPOSITED"
                outputLabelId="TR_RECEIVED"
                input={input}
                output={output}
                receiptTokenSide="output"
            />
        </YieldFlowComplete>
    );
};
