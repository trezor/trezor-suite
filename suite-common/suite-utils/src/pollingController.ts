import { type IntervalId } from '@trezor/type-utils';

type PollingCallback = () => Promise<void> | void;

export class PollingController {
    private intervalId: IntervalId | null = null;
    private running = false;
    private generation = 0;

    start(callback: PollingCallback, intervalMs: number) {
        if (this.intervalId) return;

        this.intervalId = setInterval(async () => {
            if (this.running) return;
            this.running = true;
            try {
                await callback();
            } catch (error: unknown) {
                console.error(error);
            } finally {
                this.running = false;
            }
        }, intervalMs);
    }

    stop() {
        // A restart may still be waiting for its initial callback before creating the interval.
        this.generation++;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    async restart(callback: PollingCallback, intervalMs: number) {
        this.stop();
        const { generation } = this;

        try {
            await callback();
        } catch (error: unknown) {
            console.error(error);
        }

        if (generation === this.generation) {
            this.start(callback, intervalMs);
        }
    }
}
