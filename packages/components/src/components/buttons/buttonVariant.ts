import { createContext, useContext, useSyncExternalStore } from 'react';

import { type ButtonIntent } from './types';

/**
 * PROTOTYPE: lets testers flip every button in the app between the design in production
 * (`current`) and the proposed one (`new`: 150px minimum width, `explore` instead of `brand`)
 * without reloading. Not meant to be merged.
 */
export const buttonVariants = ['current', 'new'] as const;
export type ButtonVariant = (typeof buttonVariants)[number];

const STORAGE_KEY = 'prototype:buttonVariant';
const URL_PARAM = 'buttonVariant';
const DEFAULT_VARIANT: ButtonVariant = 'new';

export const NEW_BUTTON_MIN_WIDTH = 150;

const isButtonVariant = (value: unknown): value is ButtonVariant =>
    buttonVariants.includes(value as ButtonVariant);

const readStoredVariant = (): ButtonVariant | undefined => {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);

        return isButtonVariant(stored) ? stored : undefined;
    } catch {
        return undefined;
    }
};

const writeStoredVariant = (value: ButtonVariant) => {
    try {
        window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
        // Storage can be unavailable (private mode); the switch still works for this session.
    }
};

// A shared link like `...?buttonVariant=current` opens straight into the requested variant.
const readUrlVariant = (): ButtonVariant | undefined => {
    try {
        const fromUrl = new URLSearchParams(window.location.search).get(URL_PARAM);

        return isButtonVariant(fromUrl) ? fromUrl : undefined;
    } catch {
        return undefined;
    }
};

const getInitialVariant = (): ButtonVariant => {
    if (typeof window === 'undefined') {
        return DEFAULT_VARIANT;
    }

    const fromUrl = readUrlVariant();
    if (fromUrl) {
        writeStoredVariant(fromUrl);

        return fromUrl;
    }

    return readStoredVariant() ?? DEFAULT_VARIANT;
};

let currentVariant: ButtonVariant = getInitialVariant();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

const getSnapshot = () => currentVariant;

export const getButtonVariant = getSnapshot;

export const setButtonVariant = (value: ButtonVariant) => {
    if (value === currentVariant) return;

    currentVariant = value;
    writeStoredVariant(value);
    listeners.forEach(listener => listener());
};

export const toggleButtonVariant = () =>
    setButtonVariant(currentVariant === 'new' ? 'current' : 'new');

/**
 * Pins every button below it to one variant, so the comparison page can render both side by
 * side whatever the global switch says.
 */
export const ButtonVariantOverrideContext = createContext<ButtonVariant | undefined>(undefined);

export const useButtonVariant = (): ButtonVariant => {
    const globalVariant = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    const override = useContext(ButtonVariantOverrideContext);

    return override ?? globalVariant;
};

export const resolveButtonIntent = (intent: ButtonIntent, variant: ButtonVariant): ButtonIntent =>
    variant === 'new' && intent === 'brand' ? 'explore' : intent;
