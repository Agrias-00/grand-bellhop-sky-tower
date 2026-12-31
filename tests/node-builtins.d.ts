// Minimal ambient declarations for built-in Node modules used by tests and soak script
// so `tsc --noEmit` stays offline without installing @types/node.
declare module 'node:test' {
  export default function test(name: string, fn: () => void | Promise<void>): void;
}

declare module 'node:assert/strict' {
  const assert: {
    equal<T>(actual: T, expected: T, message?: string): void;
    deepEqual<T>(actual: T, expected: T, message?: string): void;
    ok(value: unknown, message?: string): asserts value;
  };
  export default assert;
}

declare module 'node:perf_hooks' {
  export const performance: {
    now(): number;
  };
}
