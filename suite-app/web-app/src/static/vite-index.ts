/*
 * This entry is only used for Vite dev server!
 */

import { readStorageEarly } from '@trezor/suite/storage-early-read';

const observer = new MutationObserver(() => {
    const appElement = document.getElementById('app');
    if (appElement) {
        observer.disconnect();

        // Runs while the app chunks download, so the app finds its state already read.
        const earlyStorageRead = readStorageEarly();

        import('../createSuiteWebCompositionRoot')
            .then(({ createSuiteWebCompositionRoot }) => {
                const { app } = createSuiteWebCompositionRoot({ earlyStorageRead });

                return app(appElement);
            })
            .catch(err => console.error(err)); // Fatal error
    }
});

observer.observe(document.body, {
    childList: true,
});
