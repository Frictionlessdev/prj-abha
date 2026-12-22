import { all, create } from 'mathjs';

/**
 * D3: checkers run against student-supplied free text, so `evaluate`'s
 * expression parser must not be able to reach arbitrary JS. `import` is
 * the real injection vector (an expression can call `import({...})` to
 * register new "functions" at runtime); `createUnit` lets an expression
 * mint new unit names, which `checkUnits` has no legitimate need for.
 * `evaluate`/`parse`/`symbolicEqual`/`unit` all stay enabled - disabling
 * `parse` as the Lead's plan first suggested turned out to break
 * `symbolicEqual` itself, which calls `parse` internally (confirmed
 * empirically, not guessed - mathjs's own `simplify.js` throws on it).
 */
// `all` is always defined (mathjs's own real export) - the `| undefined`
// TypeScript infers is this project's `noUncheckedIndexedAccess` tsconfig
// flag reacting to how mathjs's .d.ts destructures it from a `Record<string,
// FactoryFunctionMap>`, not a real possibility at runtime.
export const restrictedMath = create(all!, {});
restrictedMath.import(
  {
    import: () => {
      throw new Error('Function import is disabled');
    },
    createUnit: () => {
      throw new Error('Function createUnit is disabled');
    },
  },
  { override: true },
);

/** Guards against pathologically long expressions before they ever reach the parser. */
export const MAX_EXPRESSION_LENGTH = 500;
