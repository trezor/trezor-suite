import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { useTokenMetadata } from '@suite-common/token';
import {
    type TokenDefinitionsRootState,
    selectIsSpecificCoinDefinitionKnown,
} from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { BlurUrls, type BlurUrlsProps } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type OptionalKey } from '@trezor/type-utils';

type TokenUrlBlurProps = OptionalKey<BlurUrlsProps, 'tooltipContent'> & {
    networkSymbol: NetworkSymbol;
    tokenContract: TokenAddress;
};

export const TokenUrlBlur = ({
    text,
    networkSymbol,
    tokenContract,
    tooltipContent = <Translation id="TR_URL_IN_TOKEN" />,
}: TokenUrlBlurProps) => {
    const isDefinitionKnown = useSelector((state: TokenDefinitionsRootState) =>
        selectIsSpecificCoinDefinitionKnown(state, networkSymbol, tokenContract),
    );
    const tokenMetadata = useTokenMetadata(networkSymbol, tokenContract);

    if (isDefinitionKnown || tokenMetadata?.isRecognized) return text;

    return <BlurUrls text={text} tooltipContent={tooltipContent} />;
};
