import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import Home from './page';

describe('Home', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('shows empty state when API returns no URLs', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => [],
            })
        );

        render(<Home />);

        expect(await screen.findByText(/No shortened links yet/i)).toBeInTheDocument();
        expect(screen.getByText('SnipScale')).toBeInTheDocument();
        expect(screen.getByText(/Active Links \(0\)/)).toBeInTheDocument();
    });
});