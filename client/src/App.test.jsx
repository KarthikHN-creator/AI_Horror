import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';

describe('landing page', () => {
  it('introduces the fictional investigation game and offers a start action', () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /some things leave evidence/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /begin an investigation/i })).toBeTruthy();
    expect(screen.getByText(/psychological horror/i)).toBeTruthy();
  });
});
