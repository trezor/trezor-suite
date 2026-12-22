import { useEffect, useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';

import { Translation, type TranslationKey } from '@suite/intl';
import { Card, Column, H4, Paragraph, motionEasing } from '@trezor/components';

type FirmwareTip = {
    title: TranslationKey;
    body: TranslationKey;
};

const FIRMWARE_TIPS = [
    { title: 'TR_FIRMWARE_TIP_DEVICE_TITLE', body: 'TR_FIRMWARE_TIP_DEVICE' },
    { title: 'TR_FIRMWARE_TIP_ASSETS_TITLE', body: 'TR_FIRMWARE_TIP_ASSETS' },
    { title: 'TR_FIRMWARE_TIP_SUITE_TITLE', body: 'TR_FIRMWARE_TIP_SUITE' },
    { title: 'TR_BACKUP', body: 'TR_FIRMWARE_TIP_BACKUP' },
    { title: 'TR_FIRMWARE_TIP_OPEN_SOURCE_TITLE', body: 'TR_FIRMWARE_TIP_OPEN_SOURCE' },
    { title: 'TR_FIRMWARE_TIP_HISTORY_TITLE', body: 'TR_FIRMWARE_TIP_HISTORY' },
    { title: 'TR_FIRMWARE_TIP_NAME_TITLE', body: 'TR_FIRMWARE_TIP_NAME' },
    { title: 'TR_FIRMWARE_TIP_WORLDWIDE_TITLE', body: 'TR_FIRMWARE_TIP_WORLDWIDE' },
] as const satisfies readonly FirmwareTip[];

type RotatingPhrasesProps = {
    interval?: number;
};

export const RotatingPhrases = ({ interval = 10000 }: RotatingPhrasesProps) => {
    const [index, setIndex] = useState(0);

    const tip = FIRMWARE_TIPS[index] ?? FIRMWARE_TIPS[0];

    useEffect(() => {
        const id = setInterval(() => {
            setIndex(prev => (prev + 1) % FIRMWARE_TIPS.length);
        }, interval);

        return () => clearInterval(id);
    }, [interval]);

    return (
        <Card type="contrast" paddingType="large">
            <H4
                typographyStyle="body-sm-strong"
                intent="neutral"
                priority="secondary"
                align="center"
                margin={{ bottom: 4 }}
            >
                <Translation id="TR_GOOD_TO_KNOW" />
            </H4>
            <div role="status" aria-live="polite" aria-atomic>
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        transition={{ duration: 0.3, ease: motionEasing.enter }}
                    >
                        <Column gap={2}>
                            <Paragraph typographyStyle="headline-sm" align="center">
                                <Translation id={tip.title} />
                            </Paragraph>
                            <Paragraph align="center">
                                <Translation id={tip.body} />
                            </Paragraph>
                        </Column>
                    </motion.div>
                </AnimatePresence>
            </div>
        </Card>
    );
};
