export const loadString = () => import('forward-dynamic').then(m => m.default);
export const loadStringComposite = () =>
	import('forward-dynamic-composite', { with: { type: 'custom' } }).then(m => m.default);
export const loadExpressionObject = specifier => import(specifier).then(m => m.default);
export const unexecutedReplacementImport = () => import('expression-' + 'replacement');
