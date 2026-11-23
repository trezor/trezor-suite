import { useEffect, useMemo, useState } from 'react';

import { Address, copyAddressToClipboard, showCopyAddressModal } from '@suite/address';
import { AssetIcon, AssetName, AssetSymbol } from '@suite/assets';
import { HiddenPlaceholder, RedactNumericalValue } from '@suite/discreet-mode';
import { selectIsCopyAddressModalShown } from '@suite/flags';
import { Translation } from '@suite/intl';
import { selectIsSpecificCoinDefinitionKnown } from '@suite-common/token-definitions';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { type Explorer, getNetwork } from '@suite-common/wallet-config';
import { selectExplorer } from '@suite-common/wallet-core';
import {
    getContractAddressForNetworkSymbol,
    getTokenExplorerUrl,
    hasNetworkFeatures,
    isErc4626,
    isNftToken,
} from '@suite-common/wallet-utils';
import { Banner, Card, Column, IconButton, Link, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretDownIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { clearSendFormPrefill } from '#src/actions/suite/suiteActions';
import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';
import { selectSendFormPrefill } from '#src/selectors/suite/suiteSelectors';
import { getTokenAddressTranslationId } from '#src/utils/wallet/tokenUtils';

import { SelectTokenAssetModal } from './SelectTokenAssetModal/SelectTokenAssetModal';
import { useNFTOptions } from './SelectTokenAssetModal/hooks/useNFTOptions';

type TokenSelectProps = {
    outputId: number;
};

export const TokenSelect = ({ outputId }: TokenSelectProps) => {
    // React Compiler: `watch` keeps one identity for the form's whole life, so a compiled
    // render-time read of it freezes on the first render. Remove once these reads move to
    // `useWatch` or out of render.
    'use no memo';

    const { account, setAmount, getValues, getDefaultValue, watch, setValue, setDraftSaveRequest } =
        useSendFormContext();

    const { dispatch } = useServices(injectDispatch);

    const sendFormPrefill = useSelector(selectSendFormPrefill);

    const [isTokensModalActive, setIsTokensModalActive] = useState(false);
    const [prefill, setPrefill] = useState(sendFormPrefill);

    const explorer = useSelector(state => selectExplorer(state, account.symbol)) as Explorer;
    const shouldShowCopyAddressModal = useSelector(selectIsCopyAddressModalShown);

    const tokenInputName = `outputs.${outputId}.token` as const;
    const tokenContractAddress = watch(tokenInputName);
    const nftTokenId = watch(`outputs.${outputId}.nftTokenId`);

    const isTokenKnown = useSelector(state =>
        selectIsSpecificCoinDefinitionKnown(
            state,
            account.symbol,
            (tokenContractAddress || '') as TokenAddress,
        ),
    );

    const isSetMaxActive = getDefaultValue('setMaxOutputId') === outputId;

    // Amount needs to be re-validated again AFTER token change propagation (decimal places, available balance)
    // watch token change and use "useSendFormFields.setAmount" util for validation (if amount is set)
    // if Amount is not valid 'react-hook-form' will set an error to it, and composeTransaction will be prevented
    // N0TE: do this conditionally only for networks with tokens and when set-max is not enabled
    const tokenWatch = watch(tokenInputName, null);

    useEffect(() => {
        if (hasNetworkFeatures(account, 'tokens') && !isSetMaxActive) {
            const amountValue = getValues(`outputs.${outputId}.amount`);
            if (amountValue) setAmount(outputId, amountValue);
        }
    }, [account, outputId, tokenWatch, setAmount, getValues, isSetMaxActive]);

    useEffect(() => {
        if (prefill) {
            setValue(tokenInputName, prefill.contractAddress, {
                shouldValidate: true,
                shouldDirty: true,
            });
            setValue(
                `outputs.${outputId}.nftTokenId`,
                prefill.type === 'nft' ? prefill.tokenId : undefined,
                { shouldDirty: true },
            );
            if (prefill.type === 'nft') {
                // Always one item for now, also for ERC-1155.
                setValue(`outputs.${outputId}.amount`, '1', { shouldDirty: true });
            }
            setDraftSaveRequest(true);
            setPrefill(undefined);
            dispatch(clearSendFormPrefill());
        }
    }, [prefill, outputId, setValue, tokenInputName, setDraftSaveRequest, dispatch]);

    const selectedToken = useMemo(
        () => account.tokens?.find(token => token.contract === tokenContractAddress),
        [account.tokens, tokenContractAddress],
    );
    const selectedTokenAddress = selectedToken ? toTokenAddress(selectedToken.contract) : undefined;

    const hasStandardTokens = !!account.tokens?.some(token => !isNftToken(token));
    const hasSelectableNFTs = useNFTOptions(account).length > 0;
    const hasSelectableAssets = hasStandardTokens || hasSelectableNFTs;
    const onOpenTokensModal = hasSelectableAssets ? () => setIsTokensModalActive(true) : undefined;

    const networkTokenContractAddress =
        selectedToken && getContractAddressForNetworkSymbol(account.symbol, selectedToken.contract);

    const isDeFiToken = !!selectedToken && isErc4626(selectedToken);

    return (
        <>
            {isTokensModalActive && (
                <SelectTokenAssetModal
                    onModalClose={() => setIsTokensModalActive(false)}
                    outputId={outputId}
                    tokenInputName={tokenInputName}
                />
            )}

            <Card
                type="raised"
                paddingType="normal"
                onClick={onOpenTokensModal}
                data-testid="@wallet/send/token-select"
            >
                <Row justifyContent="space-between" height={64}>
                    <Row justifyContent="flex-start" gap={12}>
                        {selectedTokenAddress ? (
                            <AssetIcon
                                networkSymbol={account.symbol}
                                contractAddress={selectedTokenAddress}
                                size={24}
                                shouldTryToFetch={isTokenKnown}
                            />
                        ) : (
                            <AssetIcon networkSymbol={account.symbol} size={40} showNetworkIcon />
                        )}
                        <Column alignItems="flex-start">
                            <Row justifyContent="flex-start">
                                <Text
                                    intent="neutral"
                                    typographyStyle="body-md"
                                    data-testid={`@wallet/send/token-name/${outputId}`}
                                >
                                    <AssetName
                                        networkSymbol={account.symbol}
                                        contractAddress={selectedTokenAddress}
                                    />
                                </Text>
                            </Row>
                            <Row>
                                <Text
                                    intent="neutral"
                                    priority="secondary"
                                    typographyStyle="body-sm"
                                >
                                    {nftTokenId !== undefined &&
                                    selectedToken &&
                                    isNftToken(selectedToken) ? (
                                        <HiddenPlaceholder>
                                            #<RedactNumericalValue value={nftTokenId} />
                                        </HiddenPlaceholder>
                                    ) : (
                                        <>
                                            <HiddenPlaceholder>
                                                <FormattedCryptoAmount
                                                    value={
                                                        selectedToken?.balance ||
                                                        account.formattedBalance
                                                    }
                                                    networkSymbol={account.symbol}
                                                    contractAddress={selectedTokenAddress}
                                                    isCompact
                                                    data-testid={tokenInputName}
                                                />
                                            </HiddenPlaceholder>{' '}
                                            <BaseCurrencyValue
                                                tokenAddress={
                                                    selectedToken?.contract as TokenAddress
                                                }
                                                amount={
                                                    selectedToken?.balance ||
                                                    account.formattedBalance
                                                }
                                                symbol={account.symbol}
                                                showApproximationIndicator
                                            />
                                        </>
                                    )}
                                </Text>
                            </Row>
                            {networkTokenContractAddress && (
                                <Row justifyContent="flex-start">
                                    <Text
                                        intent="neutral"
                                        priority="secondary"
                                        typographyStyle="body-sm"
                                    >
                                        <Row gap={4}>
                                            <Translation
                                                id={getTokenAddressTranslationId(
                                                    account.networkType,
                                                )}
                                            />
                                            <Link
                                                href={getTokenExplorerUrl(
                                                    explorer,
                                                    getNetwork(account.symbol).networkType,
                                                    selectedToken,
                                                )}
                                                onClick={ev => ev.stopPropagation()}
                                            >
                                                <Address
                                                    isTruncated
                                                    value={networkTokenContractAddress}
                                                    typographyStyle="body-sm"
                                                    intent="neutral"
                                                    priority="secondary"
                                                    isCopyAllowed
                                                    data-testid={`@wallet/send/token-contract/${outputId}`}
                                                    onCopy={() => {
                                                        dispatch(
                                                            shouldShowCopyAddressModal
                                                                ? showCopyAddressModal(
                                                                      networkTokenContractAddress,
                                                                      'contract',
                                                                  )
                                                                : copyAddressToClipboard(
                                                                      networkTokenContractAddress,
                                                                  ),
                                                        );
                                                    }}
                                                />
                                            </Link>
                                        </Row>
                                    </Text>
                                </Row>
                            )}
                        </Column>
                    </Row>
                    {hasSelectableAssets && (
                        <IconButton
                            icon={CaretDownIcon}
                            intent="neutral"
                            priority="secondary"
                            tooltip={{ isActive: false }}
                        />
                    )}
                </Row>

                {isDeFiToken && (
                    <Banner
                        icon
                        intent="info"
                        title={
                            <Translation
                                id="TR_DEFI_YIELD_TOKEN_BANNER_TITLE"
                                values={{
                                    token: (
                                        <AssetSymbol
                                            networkSymbol={account.symbol}
                                            contractAddress={selectedTokenAddress}
                                        />
                                    ),
                                }}
                            />
                        }
                        description={<Translation id="TR_DEFI_YIELD_TOKEN_BANNER_DESCRIPTION" />}
                        margin={{ top: 16 }}
                    />
                )}
            </Card>
        </>
    );
};
