import { Translation } from '@suite/intl';
import { Button } from '@trezor/components';
import { ArrowsCounterClockwiseIcon } from '@trezor/icons';

import { TradingUnavailableCard } from '../TradingUnavailableCard';

type TradingCatalogErrorProps = {
    onRetry: () => void;
};

export const TradingCatalogError = ({ onRetry }: TradingCatalogErrorProps) => (
    <TradingUnavailableCard
        data-testid="@trading/catalog-error"
        title={<Translation id="TR_TRADING_CATALOG_ERROR_TITLE" />}
        description={<Translation id="TR_TRADING_CATALOG_ERROR_DESCRIPTION" />}
    >
        <Button
            intent="neutral"
            priority="secondary"
            iconLeft={ArrowsCounterClockwiseIcon}
            onClick={onRetry}
            data-testid="@trading/catalog-error/retry"
        >
            <Translation id="TR_TRY_AGAIN" />
        </Button>
    </TradingUnavailableCard>
);
