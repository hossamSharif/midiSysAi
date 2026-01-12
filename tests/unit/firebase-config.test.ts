import { describe, it, expect, vi } from 'vitest';

describe('Firebase Config', () => {
  it('should initialize Firebase app', async () => {
    const { initializeApp } = await import('firebase/app');
    expect(initializeApp).toBeDefined();
    expect(vi.isMockFunction(initializeApp)).toBe(true);
  });

  it('should have auth and firestore available', async () => {
    const { getAuth } = await import('firebase/auth');
    const { getFirestore } = await import('firebase/firestore');

    expect(getAuth).toBeDefined();
    expect(getFirestore).toBeDefined();
  });
});

describe('Environment', () => {
  it('should have test environment configured', () => {
    expect(typeof window).toBe('object');
    expect(typeof document).toBe('object');
  });
});
