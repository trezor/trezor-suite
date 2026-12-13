import React, { type PropsWithChildren } from 'react';

import { renderHook } from '@testing-library/react';

import { type Getter, asGetter } from './toGetter';
import { ServicesProvider, useImperativeServices, useServices } from './useServices';

type ADep = { a: () => void };
type BDep = { b: () => void };
type GetterDep = { getSomething: Getter<[], boolean> };

const appServices: ADep & BDep & GetterDep = {
    a: jest.fn(),
    b: jest.fn(),
    getSomething: asGetter(() => true),
};

const injectA = (services: any): ADep => ({
    a: services.a,
});

const injectB = (services: any): BDep => ({
    b: services.b,
});

const injectGetter = (services: any): GetterDep => ({
    getSomething: services.getSomething,
});

const wrapper = ({ children }: PropsWithChildren) => (
    <ServicesProvider services={appServices}>{children}</ServicesProvider>
);

describe(useServices.name, () => {
    it('returns the same selected services reference across rerenders', () => {
        const { result, rerender } = renderHook(() => useServices(injectA, injectB), {
            wrapper,
        });

        const firstSelectedServices = result.current;

        rerender();

        expect(result.current).toBe(firstSelectedServices);
    });

    it('returns a new selected services object when selectors change', () => {
        const { result, rerender } = renderHook(
            ({ includeB }: { includeB: boolean }) =>
                includeB ? useServices(injectA, injectB) : useServices(injectA),
            {
                wrapper,
                initialProps: { includeB: false },
            },
        );

        const firstSelectedServices = result.current;

        rerender({ includeB: true });

        expect(result.current).not.toBe(firstSelectedServices);
        expect(result.current).toEqual({ a: appServices.a, b: appServices.b });
    });

    it('returns a new selected services object when the provider services change', () => {
        let currentServices = appServices;
        const dynamicWrapper = ({ children }: PropsWithChildren) => (
            <ServicesProvider services={currentServices}>{children}</ServicesProvider>
        );

        const { result, rerender } = renderHook(() => useServices(injectA), {
            wrapper: dynamicWrapper,
        });

        const firstSelectedServices = result.current;
        const nextServices = { ...appServices, a: jest.fn() };
        currentServices = nextServices;

        rerender();

        expect(result.current).not.toBe(firstSelectedServices);
        expect(result.current.a).toBe(nextServices.a);
    });
});

describe(useImperativeServices.name, () => {
    it('hands out a dependency containing a getter', () => {
        const { result } = renderHook(() => useImperativeServices(injectGetter), { wrapper });

        expect(result.current.getSomething).toBe(appServices.getSomething);
    });
});
