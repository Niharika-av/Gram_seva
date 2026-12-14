import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { validateImageFiles } from '../services/complaintsService';
import { ALLOWED_STATUS_TRANSITIONS } from '../types/database';

describe('GramSeva Core & UI Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });
  it('renders Home page and switches between English and Kannada', () => {
    render(<App />);
    expect(screen.getByText(/Transparent Village Governance/i)).toBeInTheDocument();

    const langBtn = screen.getByRole('button', {
      name: /Switch language between English and Kannada/i,
    });
    fireEvent.click(langBtn);

    expect(screen.getByText(/ನಿಮ್ಮ ಗ್ರಾಮದ ಪಾರದರ್ಶಕ ಆಡಳಿತ/i)).toBeInTheDocument();
  });

  it('opens HelpChatbot and provides guidance without inventing complaint status', () => {
    render(<App />);
    const openBtn = screen.getByRole('button', { name: /Open GramSeva Help Assistant/i });
    fireEvent.click(openBtn);

    expect(screen.getByText(/cannot check private complaint statuses/i)).toBeInTheDocument();
    const input = screen.getByPlaceholderText(/Ask how to submit or track/i);
    fireEvent.change(input, { target: { value: 'How do I track my ID?' } });
    fireEvent.submit(input.closest('form')!);

    expect(screen.getByText(/GS-YYYY-NNNNN Reference ID/i)).toBeInTheDocument();
  });

  it('validates image file types, count, and 5MB size limit', () => {
    const validFile = new File(['abc'], 'road.jpg', { type: 'image/jpeg' });
    expect(validateImageFiles([validFile])).toBeNull();

    const invalidType = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFiles([invalidType])).toMatch(/Unsupported file type/i);

    const tooMany = [validFile, validFile, validFile, validFile, validFile];
    expect(validateImageFiles(tooMany)).toMatch(/up to 4 images/i);

    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.png', {
      type: 'image/png',
    });
    expect(validateImageFiles([oversized])).toMatch(/exceeds the 5 MB limit/i);
  });

  it('enforces valid complaint status transitions', () => {
    expect(ALLOWED_STATUS_TRANSITIONS.Submitted).toEqual([
      'Under Review',
      'In Progress',
      'Rejected',
    ]);
    expect(ALLOWED_STATUS_TRANSITIONS.Resolved).toEqual([]);
    expect(ALLOWED_STATUS_TRANSITIONS.Rejected).toEqual([]);
  });
});
