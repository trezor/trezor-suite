import { Translation } from '@suite/intl';
import { Button, Column, Paragraph, Text } from '@trezor/components';

import { useNorthStarNavigation } from '../navigation/useNorthStarNavigation';

type NotInWalletStateProps = {
    subject: 'account' | 'asset';
    /** In a side panel it is not the page's heading, and there is no page to leave for Home. */
    placement?: 'page' | 'panel';
};

/**
 * Shown in place of an account or an asset the selected wallet does not have: the wallet was
 * switched, the account was archived, or the link is old. It says so and offers the way Home.
 */
export const NotInWalletState = ({ subject, placement = 'page' }: NotInWalletStateProps) => {
    const { openHome } = useNorthStarNavigation();

    return (
        <Column
            gap={16}
            alignItems="flex-start"
            data-testid={`@north-star/not-in-wallet/${subject}`}
        >
            <Column gap={4} alignItems="flex-start">
                <Text
                    as={placement === 'page' ? 'h1' : 'div'}
                    typographyStyle="body-md-strong"
                    margin={{ top: 0, bottom: 0 }}
                >
                    <Translation
                        id={
                            subject === 'account'
                                ? 'TR_NS_ACCOUNT_NOT_FOUND'
                                : 'TR_NS_NOT_IN_WALLET_ASSET'
                        }
                    />
                </Text>
                <Paragraph typographyStyle="body-md" color="contentSecondary">
                    <Translation id="TR_NS_NOT_IN_WALLET_HINT" />
                </Paragraph>
            </Column>
            {placement === 'page' && (
                <Button
                    size="small"
                    intent="neutral"
                    priority="secondary"
                    onClick={openHome}
                    data-testid="@north-star/not-in-wallet/home"
                >
                    <Translation id="TR_NS_BACK_TO_HOME" />
                </Button>
            )}
        </Column>
    );
};
