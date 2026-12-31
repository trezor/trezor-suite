// Polyfill to support plural syntax
import 'intl-pluralrules';

// Polyfill Intl for iOS D(Hermes doesn't support some Intl features natively on iOS)
// Always required - base polyfills
import '@formatjs/intl-getcanonicallocales/polyfill.js';
import '@formatjs/intl-locale/polyfill.js';
// Intl.ListFormat polyfill and locale data
import '@formatjs/intl-listformat/polyfill.js';
import '@formatjs/intl-listformat/locale-data/en.js';
import '@formatjs/intl-listformat/locale-data/cs.js';
import '@formatjs/intl-listformat/locale-data/de.js';
import '@formatjs/intl-listformat/locale-data/id.js';
import '@formatjs/intl-listformat/locale-data/pt.js';
import '@formatjs/intl-listformat/locale-data/ja.js';

import { IntlProvider as ReactIntlProvider } from 'react-intl';
import { useSelector } from 'react-redux';

import { useSystemLocaleListener } from './hooks/useSystemLocaleListener';
import { useTranslatedMessages } from './hooks/useTranslatedMessages';
import { DEFAULT_LOCALE } from './languages';
import { selectSupportedLanguageLocale } from './localeSlice';

export const IntlProvider = ({ children }: { children: React.ReactNode }) => {
    useSystemLocaleListener();

    const locale = useSelector(selectSupportedLanguageLocale);
    const messages = useTranslatedMessages();

    return (
        <ReactIntlProvider locale={locale} defaultLocale={DEFAULT_LOCALE} messages={messages}>
            {children}
        </ReactIntlProvider>
    );
};
