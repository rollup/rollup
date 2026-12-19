import { effects as declarationEffects } from './declaration.js';
import { effects as expressionEffects } from './expression.js';

assert.deepStrictEqual(declarationEffects, ['default']);
assert.deepStrictEqual(expressionEffects, ['default']);
