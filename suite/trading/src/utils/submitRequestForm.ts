import { type DesktopApiDep } from '@suite/desktop-app-api';
import { isDesktop } from '@trezor/env-utils';

export const submitRequestForm = async (
    deps: DesktopApiDep<'getHttpReceiverAddress'>,
    formMethod: 'GET' | 'POST' | 'IFRAME',
    formAction: string,
    formTarget: '_blank' | '_self',
    fields: {
        [key: string]: string;
    },
) => {
    if (formMethod === 'IFRAME') {
        return;
    }

    if (formMethod === 'GET' && formAction) {
        setTimeout(() => {
            window.open(formAction, isDesktop() ? '_blank' : formTarget);
        }, 100);

        return;
    }

    if (isDesktop()) {
        let params = `a=${encodeURIComponent(formAction)}`;
        Object.entries(fields).forEach(([k, v]) => {
            params += `&${k}=${encodeURIComponent(v)}`;
        });
        const serverUrl = await deps.desktopApi.getHttpReceiverAddress('/buy-post');
        window.open(`${serverUrl}?${params}`, '_blank');
    } else {
        const form = document.createElement('form');
        form.method = formMethod;
        form.action = formAction;
        Object.entries(fields).forEach(([key, value]) => {
            const hiddenField = document.createElement('input');
            hiddenField.type = 'hidden';
            hiddenField.name = key;
            hiddenField.value = value;
            form.appendChild(hiddenField);
        });

        if (!document.body) {
            return;
        }
        document.body.appendChild(form);
        form.submit();
    }
};
