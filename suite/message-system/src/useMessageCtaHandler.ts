import { useExternalLink } from '@suite/external-links';
import { type Route, gotoThunk } from '@suite/router';
import { type CTA } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type MessageCta = Pick<CTA, 'action' | 'link' | 'anchor'>;

export const useMessageCtaHandler = (cta?: MessageCta) => {
    const { dispatch } = useServices(injectDispatch);
    const externalLink = useExternalLink(cta?.link);

    return () => {
        switch (cta?.action) {
            case 'internal-link':
                dispatch(
                    gotoThunk({
                        routeName: cta.link as Route['name'],
                        anchor: cta.anchor,
                        preserveParams: true,
                    }),
                );
                break;
            case 'external-link':
                window.open(externalLink, '_blank');
                break;
        }
    };
};
