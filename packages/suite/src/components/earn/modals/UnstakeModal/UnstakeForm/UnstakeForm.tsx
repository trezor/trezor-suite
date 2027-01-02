import { useWatch } from 'react-hook-form';

import { BaseCurrencyValue } from '@suite/amount';
import { AssetSymbol } from '@suite/assets';
import { Fees } from '@suite/fees';
import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import {
    formatStakingAmount,
    getStakingOperationAvailability,
    useStakingAccountPosition,
} from '@suite-common/earn-staking';
import { useFormatters } from '@suite-common/formatters';
import { getSolanaUnstakeAmountBounds, getStakingHelpCenterLink } from '@suite-common/wallet-core';
import { Banner, Card, Column, InfoItem, Link, Tooltip } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { StakePreparationError } from '#src/components/earn/forms/StakePreparationError';
import { SolanaStakingLimitBanner } from '#src/components/suite/modals/ReduxModal/UserContextModal/SolanaStakingLimitBanner';
import { useWithdrawalFormContext } from '#src/hooks/earn/useWithdrawalForm';
import { OUTPUT_AMOUNT } from '#src/types/earn/earnFormFields';
import { isStakingFeeAdjustable, toStakingFormAmount } from '#src/utils/earn/stakingFormUtils';

import { ApproximateInstantEthAmount } from './ApproximateInstantEthAmount';
import { UnstakeInputs } from './UnstakeInputs';
import { EarnAvailableBalance } from '../../StakeModal/StakeForm/EarnAvailableBalance';

type InputErrorLeaves = { type: string | undefined; message: string | undefined };

// The first error among the amount fields, as the banner under the inputs shows it.
const getInputError = (fieldErrors: InputErrorLeaves[]) => {
    const error = fieldErrors.find(({ type }) => type !== undefined);

    return error?.type === undefined ? null : { type: error.type, message: error.message };
};

export const UnstakeForm = () => {
    const {
        account,
        formState: { errors },
        handleSubmit,
        submit,
        approximatedInstantEthAmount,
        changeFeeLevel,
        feeInfo,
        composedLevels,
        hasComposeError,
        retryPreparation,
        methods,
        control,
        onCryptoAmountChange,
        unstakableBalance,
        isCardanoBalanceEmpty,
    } = useWithdrawalFormContext();

    const { CryptoAmountFormatter } = useFormatters();
    const { position, totals, access } = useStakingAccountPosition(account.key);

    const { symbol, networkType } = account;
    const isCardanoNetwork = networkType === 'cardano';

    // The claim banner follows the position's offer; a kill switch disables the claim elsewhere.
    const canClaim =
        getStakingOperationAvailability({ position, access, operation: 'withdraw' }) !==
        'unavailable';

    const claimableAmount = formatStakingAmount({
        amount: totals.withdrawable,
        networkSymbol: symbol,
    });

    const outputAmount = useWatch({ control, name: OUTPUT_AMOUNT });

    // Leaf reads: react-hook-form edits `errors` in place, so the object itself never changes.
    const cryptoErrorType = errors.cryptoInput?.type;
    const cryptoErrorMessage = errors.cryptoInput?.message;
    const fiatErrorType = errors.fiatInput?.type;
    const fiatErrorMessage = errors.fiatInput?.message;
    const outputErrorType = errors.outputs?.[0]?.amount?.type;
    const outputErrorMessage = errors.outputs?.[0]?.amount?.message;

    const inputError = getInputError([
        { type: cryptoErrorType, message: cryptoErrorMessage },
        { type: fiatErrorType, message: fiatErrorMessage },
        { type: outputErrorType, message: outputErrorMessage },
    ]);
    const showError = inputError !== null && !['required', 'min'].includes(inputError.type);

    const unstakeAmountBounds =
        inputError?.type === 'solanaUnstakeAmount'
            ? getSolanaUnstakeAmountBounds(account, outputAmount ?? '')
            : null;

    const renderClickableUnstakeAmount = (amount: string) => (
        <Link onClick={() => onCryptoAmountChange(amount)}>{amount}</Link>
    );
    const renderUnstakeAmountFiat = (amount: string) => (
        <BaseCurrencyValue amount={amount} symbol={account.symbol} showApproximationIndicator>
            {({ value }) => (value ? <>&nbsp;({value})</> : null)}
        </BaseCurrencyValue>
    );
    const shouldShowInstantWithdrawalEthAmount =
        approximatedInstantEthAmount && BigNumber(approximatedInstantEthAmount).gt(0);

    const { formState } = methods;

    return (
        <Form form={methods} formState={formState} onSubmit={handleSubmit(submit)}>
            <Column gap={32} margin={{ bottom: 20 }}>
                <Column gap={16}>
                    {isCardanoBalanceEmpty && (
                        <Banner
                            intent="warning"
                            description={
                                <Translation id="TR_STAKE_CARDANO_UNSTAKE_NEEDS_BALANCE" />
                            }
                        />
                    )}
                    {canClaim && !isCardanoNetwork && (
                        <Banner
                            intent="info"
                            description={
                                <Translation
                                    id="TR_STAKE_CAN_CLAIM_WARNING"
                                    values={{
                                        amount: CryptoAmountFormatter.format(claimableAmount, {
                                            symbol,
                                            isBalance: true,
                                            withSymbol: false,
                                        }),
                                        symbol: <AssetSymbol networkSymbol={account.symbol} />,
                                        br: <br />,
                                    }}
                                />
                            }
                        />
                    )}
                    <SolanaStakingLimitBanner
                        account={account}
                        composedLevels={composedLevels}
                        type="unstake"
                        requestedAmount={toStakingFormAmount(outputAmount, symbol)}
                    />
                </Column>
                {!isCardanoNetwork && (
                    <>
                        <EarnAvailableBalance
                            formattedBalance={unstakableBalance}
                            symbol={symbol}
                        />

                        <Column gap={20}>
                            <UnstakeInputs />
                            {showError && (
                                <Banner
                                    intent="critical"
                                    description={
                                        unstakeAmountBounds ? (
                                            <Translation
                                                id={
                                                    unstakeAmountBounds.closestLower
                                                        ? 'TR_STAKE_SOL_INVALID_UNSTAKE_AMOUNT'
                                                        : 'TR_STAKE_SOL_INVALID_UNSTAKE_AMOUNT_HIGHER_ONLY'
                                                }
                                                values={{
                                                    symbol: (
                                                        <AssetSymbol
                                                            networkSymbol={account.symbol}
                                                        />
                                                    ),
                                                    higher: renderClickableUnstakeAmount(
                                                        unstakeAmountBounds.closestHigher,
                                                    ),
                                                    higherFiat: renderUnstakeAmountFiat(
                                                        unstakeAmountBounds.closestHigher,
                                                    ),
                                                    lower: unstakeAmountBounds.closestLower
                                                        ? renderClickableUnstakeAmount(
                                                              unstakeAmountBounds.closestLower,
                                                          )
                                                        : undefined,
                                                    lowerFiat: unstakeAmountBounds.closestLower
                                                        ? renderUnstakeAmountFiat(
                                                              unstakeAmountBounds.closestLower,
                                                          )
                                                        : undefined,
                                                }}
                                            />
                                        ) : (
                                            inputError?.message
                                        )
                                    }
                                    rightContent={
                                        inputError?.type === 'solanaUnstakeAmount' ? (
                                            <Banner.Button
                                                href={getStakingHelpCenterLink(account.networkType)}
                                            >
                                                <Translation id="TR_STAKE_FIND_OUT_MORE" />
                                            </Banner.Button>
                                        ) : undefined
                                    }
                                />
                            )}
                        </Column>
                    </>
                )}

                <Card type="raised" paddingType="small">
                    <Fees
                        feeInfo={feeInfo}
                        account={account}
                        composedLevels={composedLevels}
                        changeFeeLevel={changeFeeLevel}
                        isAdjustable={isStakingFeeAdjustable(account.networkType)}
                        headerTypographyStyle="body-sm"
                    />
                </Card>

                {shouldShowInstantWithdrawalEthAmount && (
                    <InfoItem
                        data-testid="@modal/staking/instant-eth-estimate"
                        label={
                            <Tooltip
                                maxWidth={328}
                                content={
                                    <Translation id="TR_STAKE_UNSTAKING_APPROXIMATE_DESCRIPTION" />
                                }
                                hasIcon
                            >
                                <Translation
                                    id="TR_STAKE_UNSTAKING_APPROXIMATE"
                                    values={{
                                        symbol: <AssetSymbol networkSymbol={account.symbol} />,
                                    }}
                                />
                            </Tooltip>
                        }
                        typographyStyle="body-md"
                        direction="row"
                    >
                        <ApproximateInstantEthAmount
                            value={approximatedInstantEthAmount}
                            symbol={account.symbol}
                        />
                    </InfoItem>
                )}
                {!isCardanoBalanceEmpty && ((isCardanoNetwork && showError) || hasComposeError) ? (
                    <Column gap={16}>
                        {isCardanoNetwork && showError && (
                            <Banner intent="critical" description={inputError?.message} />
                        )}
                        {hasComposeError && <StakePreparationError onRetry={retryPreparation} />}
                    </Column>
                ) : null}
            </Column>
        </Form>
    );
};
