import { parseAst, parseAstAsync, parseLazyAst } from './dist/parseAst';
import type * as rollup from './dist/rollup';
import { definePlugin } from './dist/rollup';

// Plugin API
interface Options {
	extensions?: string | string[];
}

const plugin: rollup.PluginImpl<Options> = (options = {}) => {
	const _extensions = options.extensions || ['.js'];
	return {
		name: 'my-plugin',
		resolveId: {
			handler(source, _importer, _options) {
				// @ts-expect-error source is typed as string
				const _s: number = source;
			}
		}
	};
};

plugin();
plugin({ extensions: ['.js', 'json'] });

const definedPlugin = definePlugin((options: Options = {}) => {
	const _extensions = options.extensions || ['.js'];
	return {
		api: { version: 1 },
		name: 'my-plugin',
		async resolveId(source) {
			// @ts-expect-error source is typed as string
			const _s: number = source;
			await this.resolve('rollup');
		}
	};
});

const _definedPlugin: rollup.Plugin<{ version: number }> = definedPlugin();
definedPlugin({ extensions: ['.js', 'json'] });
// @ts-expect-error the options of the plugin are typed
definedPlugin({ extensions: 1 });
// @ts-expect-error a plugin needs a name
definePlugin(() => ({ resolveId: () => null }));
// @ts-expect-error resolveId cannot return a number
definePlugin(() => ({ name: 'my-plugin', resolveId: () => 1 }));

const _pluginHooks: rollup.Plugin = {
	buildStart: {
		handler() {},
		sequential: true
	},
	async load(id) {
		// @ts-expect-error id is typed as string
		const _index: number = id;
		await this.resolve('rollup');
	},
	name: 'test',
	renderChunk(_code, { modules }) {
		for (const id in modules) {
			// @ts-expect-error Cannot assign to 'code' because it is a read-only property
			modules[id].code += '\n';
		}
	},
	resolveId: {
		async handler(source, _importer, _options) {
			await this.resolve('rollup');
			// @ts-expect-error source is typed as string
			const _s: number = source;
		},
		// @ts-expect-error sequential is only supported for parallel hooks
		sequential: true
	}
};

const _pluginFileSystemMethods: rollup.Plugin = {
	async buildStart() {
		const _bytes: Uint8Array = await this.fs.readFile('main.js');
		const _text: string = await this.fs.readFile('main.js', 'utf8');
		await this.fs.chmod('main.js', 0o644);
		await this.fs.copyFile('main.js', 'copy.js', 1);
		await this.fs.writeFile('copy.js', _bytes, { encoding: null });
		await this.fs.appendFile('copy.js', 'code', { encoding: 'utf8' });
		await this.fs.rm('dir', { force: true, recursive: true });
		// @ts-expect-error rmdir has been replaced by rm
		await this.fs.rmdir('dir');
		// @ts-expect-error copyFile takes a numeric mode
		await this.fs.copyFile('main.js', 'copy.js', '644');
		// @ts-expect-error writeFile only accepts string or Uint8Array data
		await this.fs.writeFile('copy.js', new ArrayBuffer(1));
		// @ts-expect-error writeFile does not accept a plain encoding string
		await this.fs.writeFile('copy.js', 'code', 'utf8');
	},
	name: 'file-system-methods'
};

const _pluginHookFilters: rollup.Plugin = {
	load: {
		filter: {
			// @ts-expect-error 'code' filter is not supported for load
			code: 'bar',
			id: 'foo'
		},
		handler(_source) {}
	},
	name: 'test',
	resolveId: {
		filter: {
			// @ts-expect-error 'code' filter is not supported for resolveId
			code: 'bar',
			id: /foo/
		},
		handler(_source) {}
	},
	transform: {
		filter: {
			code: 'bar',
			id: 'foo'
		},
		handler(_code) {}
	}
};

const _indexSourcemapPlugin: rollup.Plugin = {
	load() {
		return {
			code: '',
			map: {
				sections: [
					{
						map: { mappings: 'AAAA', names: [], sources: ['a.js'], version: 3 },
						offset: { column: 0, line: 0 }
					}
				],
				version: 3
			}
		};
	},
	name: 'test'
};

const _amdOutputOptions: rollup.OutputOptions['amd'][] = [
	{},
	{
		autoId: undefined,
		id: undefined
	},
	{
		id: 'a'
	},
	{
		autoId: undefined,
		id: 'a'
	},
	{
		autoId: false,
		id: 'a'
	},
	{
		autoId: true,
		basePath: 'a'
	},
	{
		autoId: true
	},
	{
		autoId: true,
		basePath: undefined,
		id: undefined
	},
	{
		autoId: false
	},
	{
		autoId: false,
		// @ts-expect-error for "basePath", "autoId" needs to be true
		basePath: '',
		id: 'a'
	},
	{
		autoId: true,
		// @ts-expect-error cannot combine "id" and "autoId"
		id: 'a'
	},
	{
		// @ts-expect-error cannot combine "id" and "basePath"
		basePath: '',
		id: 'a'
	},
	// @ts-expect-error needs "autoId" for "basePath"
	{
		basePath: ''
	}
];

const _nullSourcesPlugin: rollup.Plugin = {
	load() {
		return {
			code: '',
			map: { mappings: 'AAAA', names: [], sources: [null], sourcesContent: [null], version: 3 }
		};
	},
	name: 'test'
};

// Lazy AST parents
const _lazyAst: rollup.ast.LazyNode<rollup.ast.Program> =
	null as unknown as rollup.ast.LazyNode<rollup.ast.Program>;
const _lazyAstAsEager: rollup.ast.Program = _lazyAst;
const _eagerAst: rollup.ast.Program = null as unknown as rollup.ast.Program;
const _lazyParent: rollup.ast.LazyNode<
	rollup.ast.ParentOf<rollup.ast.Program['body'][number]>
> | null = _lazyAst.body[0].parent;
const _lazyParentType: string | undefined = _lazyAst.body[0].parent?.type;
const _programParent: null = _lazyAst.parent;
// @ts-expect-error eager AST nodes do not have parents
const _eagerParent = _eagerAst.body[0].parent;
// @ts-expect-error eager nodes are not lazy nodes
const _lazyIdentifier: rollup.ast.LazyNode<rollup.ast.Identifier> =
	null as unknown as rollup.ast.Identifier;

_lazyAst.body.forEach(statement => {
	const _statementParent: rollup.ast.LazyNode<
		rollup.ast.ParentOf<rollup.ast.Program['body'][number]>
	> | null = statement.parent;
});
const _bodyParentTypes: (string | null)[] = _lazyAst.body.map(
	statement => statement.parent?.type ?? null
);

const _lazyDeclarator: rollup.ast.LazyNode<rollup.ast.VariableDeclarator> =
	null as unknown as rollup.ast.LazyNode<rollup.ast.VariableDeclarator>;
const _declaratorParent: rollup.ast.LazyNode<
	rollup.ast.ParentOf<rollup.ast.VariableDeclarator>
> | null = _lazyDeclarator.parent;
const _declaratorParentType: string | undefined = _lazyDeclarator.parent?.type;
if (_lazyDeclarator.parent?.type === 'VariableDeclaration') {
	const _declaratorGrandParent: rollup.ast.LazyNode<
		rollup.ast.ParentOf<rollup.ast.VariableDeclaration>
	> | null = _lazyDeclarator.parent.parent;
}

const _anyLiteralNode: rollup.ast.LazyNode<rollup.ast.Literal> =
	null as unknown as rollup.ast.LazyNode<rollup.ast.Literal>;
const _anyLiteralParent: rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.Literal>> | null =
	_anyLiteralNode.parent;
if (_anyLiteralParent && 'directive' in _anyLiteralParent) {
	const _directive: string = _anyLiteralParent.directive;
}
const _anyLiteralNodeValue: rollup.ast.LazyNode<rollup.ast.Literal>['value'] = null as unknown as
	string | number | bigint | boolean | RegExp | null;
const _stringLiteralValue: string = (
	null as unknown as rollup.ast.LazyNode<rollup.ast.LiteralString>
).value;
const _numberLiteralValue: number = (
	null as unknown as rollup.ast.LazyNode<rollup.ast.LiteralNumber>
).value;
const _nullLiteralValue: null = (null as unknown as rollup.ast.LazyNode<rollup.ast.LiteralNull>)
	.value;
const _directiveText: string = (null as unknown as rollup.ast.LazyNode<rollup.ast.Directive>)
	.directive;
const _expressionStatementDirective: rollup.ast.LazyNode<rollup.ast.ExpressionStatement> =
	null as unknown as rollup.ast.LazyDirective;
const _literalStringHandler: rollup.ParseAndWalkHandler<rollup.ast.LiteralString> = node => {
	const _literalValue: string = node.value;
};

const _literalParent: rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.Literal>> | null = (
	null as unknown as rollup.ast.LazyNode<rollup.ast.Literal>
).parent;
if (_literalParent?.type === 'BinaryExpression') {
	const _literalBinaryParent: rollup.ast.LazyNode<rollup.ast.BinaryExpression> = _literalParent;
}

const _binaryParent: rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.BinaryExpression>> | null =
	(null as unknown as rollup.ast.LazyNode<rollup.ast.BinaryExpression>).parent;
if (_binaryParent?.type === 'BinaryExpression') {
	const _nestedBinaryParent: rollup.ast.LazyNode<rollup.ast.BinaryExpression> = _binaryParent;
}

const _nullableInitParent:
	rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.Expression>> | null | undefined = (
	null as unknown as rollup.ast.LazyNode<rollup.ast.VariableDeclarator>
).init?.parent;

const _jsx: rollup.ast.LazyNode<rollup.ast.JSXElement> =
	null as unknown as rollup.ast.LazyNode<rollup.ast.JSXElement>;
const _jsxParent: rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.JSXElement>> | null =
	_jsx.parent;
if (_jsxParent?.type === 'ExportDefaultDeclaration') {
	const _jsxExportParent: rollup.ast.LazyNode<rollup.ast.ExportDefaultDeclaration> = _jsxParent;
}

const _fragment: rollup.ast.LazyNode<rollup.ast.JSXOpeningFragment> =
	null as unknown as rollup.ast.LazyNode<rollup.ast.JSXOpeningFragment>;
const _fragmentAttributesLength: number = _fragment.attributes.length;

const _jsxFragment: rollup.ast.LazyNode<rollup.ast.JSXFragment> =
	null as unknown as rollup.ast.LazyNode<rollup.ast.JSXFragment>;
const _jsxFragmentParent: rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.JSXFragment>> | null =
	_jsxFragment.parent;
if (_jsxFragmentParent?.type === 'JSXAttribute') {
	const _jsxAttributeParent: rollup.ast.LazyNode<rollup.ast.JSXAttribute> = _jsxFragmentParent;
}
const _jsxAttributeValue: rollup.ast.JSXAttribute['value'] =
	null as unknown as rollup.ast.JSXFragment;

const _expressionParent: rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.Expression>> | null = (
	null as unknown as rollup.ast.LazyNode<rollup.ast.Expression>
).parent;
if (_expressionParent?.type === 'ChainExpression') {
	const _chainExpressionParent: rollup.ast.LazyNode<rollup.ast.ChainExpression> = _expressionParent;
}

const _walkHandler: rollup.ParseAndWalkHandler<rollup.ast.VariableDeclarator> = (node, api) => {
	const _parent: rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.VariableDeclarator>> | null =
		node.parent;
	const _idParent: rollup.ast.LazyNode<rollup.ast.ParentOf<rollup.ast.Identifier>> | null =
		node.id.parent;
	const _idType: string = node.id.type;
	api.parseChildren();
	const scope = api.scope;
	if (scope) {
		const _kind: 'block' | 'catch' | 'class' | 'function' | 'module' = scope.kind;
		const _name: string | null = scope.name;
		const _parent: rollup.ParseAndWalkScope | null = scope.parent;
		const _containsValue: boolean = scope.contains('value');
		const _start: number = scope.start;
		const _end: number = scope.end;
		const _variables: readonly string[] = scope.variables;
		// @ts-expect-error the declared names of a scope are readonly
		scope.variables.push('value');
		// @ts-expect-error the scope positions are offsets, not objects
		const _line = scope.start.line;
		// @ts-expect-error the scope kinds are a closed union
		const _unknownKind = scope.kind === 'script';
		// @ts-expect-error only function and class scopes have a name
		const _alwaysNamed: string = scope.name;
		// @ts-expect-error the module scope has no parent
		const _parentKind: string = scope.parent.kind;
	}
};

const _arrayExpression: rollup.ast.LazyNode<rollup.ast.ArrayExpression> =
	null as unknown as rollup.ast.LazyNode<rollup.ast.ArrayExpression>;
const _arrayElements: readonly (rollup.ast.LazyNode<
	rollup.ast.Expression | rollup.ast.SpreadElement
> | null)[] = _arrayExpression.elements;

const _templateElement: rollup.ast.LazyNode<rollup.ast.TemplateElement> =
	null as unknown as rollup.ast.LazyNode<rollup.ast.TemplateElement>;
const _templateParent: rollup.ast.LazyNode<rollup.ast.TemplateLiteral> | null =
	_templateElement.parent;

// @ts-expect-error ClassBody cannot contain an Identifier
const _identifierInClassBody = _lazyIdentifier.parent?.type === 'ClassBody';

type ParsedProgram = rollup.ParseResult<rollup.ast.Program>;

const _codeEditorPlugin: rollup.Plugin = {
	async buildStart() {
		const { codeEditor } = await this.parseAndWalk(
			'const value = 1;',
			{
				VariableDeclaration(node, api) {
					api.codeEditor.remove(node.start, node.end);
				}
			},
			{ codeEditor: true }
		);
		const _hasChanged: boolean = codeEditor.hasChanged();
		const _original: string = codeEditor.original;
		const _walkResult = await this.parseAndWalk('const value = 1;', {});
		// @ts-expect-error without the option, parseAndWalk resolves to nothing
		const _missingEditor: rollup.CodeEditor = _walkResult.codeEditor;
		const codeEditorOption: boolean = Math.random() > 0.5;
		const _walkResultWithForwardedOption: void | { codeEditor: rollup.CodeEditor } =
			await this.parseAndWalk('const value = 1;', {}, { codeEditor: codeEditorOption });
		// @ts-expect-error with a boolean option, the result may not contain an editor
		const _editorFromForwardedWalkOption = _walkResultWithForwardedOption.codeEditor;
		const _sharedWalkOptions: rollup.ParseAndWalkOptions = { collectScopes: true };
		const _walkResultFromSharedOptions: void | { codeEditor: rollup.CodeEditor } =
			await this.parseAndWalk('const value = 1;', {}, _sharedWalkOptions);
		// @ts-expect-error annotated options may request an editor
		const _notOnlyVoid: Promise<void> = this.parseAndWalk(
			'const value = 1;',
			{},
			_sharedWalkOptions
		);
		// @ts-expect-error an unknown option is rejected
		this.parseAndWalk('const value = 1;', {}, { codeEditor: true, colectScopes: true });
		// @ts-expect-error parseAndWalk is always asynchronous and does not accept async
		this.parseAndWalk('const value = 1;', {}, { async: true });
	},
	name: 'code-editor',
	async transform(code) {
		const { ast, codeEditor } = this.parse(code, { codeEditor: true });
		const _type: string = ast.type;
		const _map: rollup.SourceMap = codeEditor.generateMap({
			includeContent: true,
			source: 'main.js'
		});
		const mapOptions = { hires: true };
		// @ts-expect-error "hires" is deliberately not part of the options
		const _hiresMap = codeEditor.generateMap(mapOptions);
		const _contextEditor: rollup.CodeEditor = this.createCodeEditor(code);
		const _programFromAsyncParse: rollup.ast.Program = await this.parse(code, { async: true });
		const _programFromExplicitSyncParse: rollup.ast.Program = this.parse(code, { async: false });
		const asyncParseWithEditor = await this.parse(code, { async: true, codeEditor: true });
		const _editorFromAsyncParse: rollup.CodeEditor = asyncParseWithEditor.codeEditor;
		// @ts-expect-error an async parse resolves after an await
		const _pendingProgram: rollup.ast.Program = this.parse(code, { async: true });
		const _runtimeAsyncOption: boolean = Math.random() > 0.5;
		const _programOrPromiseFromRuntimeAsync: rollup.ast.Program | Promise<rollup.ast.Program> =
			this.parse(code, { async: _runtimeAsyncOption });
		const _pluginOptions: rollup.PluginParseOptions = { async: true };
		// @ts-expect-error plugin options may parse asynchronously
		const _syncOptionsFromPluginOptions: rollup.ParseOptions = _pluginOptions;
		// @ts-expect-error annotated options may return a promise
		const _programFromPluginOptions: rollup.ast.Program = this.parse(code, _pluginOptions);
		const parsedFromPluginOptions = await this.parse(code, _pluginOptions);
		const _narrowedParsedProgram: rollup.ast.Program =
			'codeEditor' in parsedFromPluginOptions
				? parsedFromPluginOptions.ast
				: parsedFromPluginOptions;
		const _literalOptions = { async: true } satisfies rollup.PluginParseOptions;
		const _promiseFromSatisfiedOptions: Promise<rollup.ast.Program> = this.parse(
			code,
			_literalOptions
		);
		const codeEditorOption: boolean = Math.random() > 0.5;
		const forwardedParseResult = this.parse(code, { codeEditor: codeEditorOption });
		const _parseResultWithForwardedOption: ParsedProgram = forwardedParseResult;
		// @ts-expect-error with a boolean option, the result may not contain an editor
		const _editorFromForwardedParseOption = forwardedParseResult.codeEditor;
		const _sharedOptions: rollup.ParseOptions = { allowReturnOutsideFunction: true };
		const _bareOptions = { allowReturnOutsideFunction: true };
		const _promiseFromSpreadOptions: Promise<rollup.ast.Program> = this.parse(code, {
			..._bareOptions,
			async: true
		});
		const _parseResultFromSharedOptions: ParsedProgram = this.parse(code, _sharedOptions);
		const _promiseFromSharedOptions: Promise<ParsedProgram> = this.parse(code, {
			..._sharedOptions,
			async: true
		});
		const _maybeSharedOptions: rollup.ParseOptions | undefined =
			Math.random() > 0.5 ? {} : undefined;
		const _parseResultFromForwardedOptions: ParsedProgram = this.parse(code, _maybeSharedOptions);
		const _optionsWithEditor: rollup.ParseOptions = { codeEditor: codeEditorOption };
		const _parseResultFromOptionsWithEditor: ParsedProgram = this.parse(code, _optionsWithEditor);
		const _optionsWithoutEditor: rollup.ParseOptions = { codeEditor: false, jsx: true };
		const { codeEditor: _scopedEditor } = this.parse(code, { codeEditor: { scopes: true } });
		const _scopedMap: rollup.SourceMap = _scopedEditor.generateMap();
		const { codeEditor: _autoScopedEditor } = this.parse(code, { codeEditor: { scopes: 'auto' } });
		const _autoScopedMap: rollup.SourceMap = _autoScopedEditor.generateMap();
		const { codeEditor: _defaultEditor } = this.parse(code, { codeEditor: {} });
		const _defaultMap: rollup.SourceMap = _defaultEditor.generateMap();
		const _ranges: string[] | undefined = _scopedMap.ranges;
		const _scopes: (string | null)[] | undefined = _scopedMap.scopes;
		// @ts-expect-error the scopes of a map may contain null entries
		const _notAllStrings: string[] = _scopedMap.scopes!;
		const _outputOptions: rollup.OutputOptions = { sourcemap: true, sourcemapScopes: false };
		// @ts-expect-error sourcemapScopes is a boolean
		const _invalidSourcemapScopes: rollup.OutputOptions = { sourcemapScopes: 'auto' };
		const _mapWithScopes: rollup.ExistingRawSourceMap = {
			mappings: 'AAAA',
			names: [],
			ranges: ['AAA'],
			scopes: [null, 'BAAA'],
			sources: ['main.js'],
			version: 3
		};
		const _transformWithScopes: rollup.TransformResult = { code, map: _mapWithScopes };
		// @ts-expect-error the scopes of a raw map may contain null entries
		const _allScopeStrings: string[] = [..._mapWithScopes.scopes!];
		const _hasSourcemapScopes = (options: rollup.NormalizedOutputOptions): boolean =>
			options.sourcemapScopes;
		// @ts-expect-error scopes only accepts booleans and "auto"
		this.parse(code, { codeEditor: { scopes: 'yes' } });
		// @ts-expect-error the option is called scopes
		this.parse(code, { codeEditor: { scope: true } });
		// @ts-expect-error scopes is not a map option
		codeEditor.generateMap({ scopes: true });
		// @ts-expect-error the result may contain an editor
		const _notOnlyProgram: rollup.ast.Program = this.parse(code, _optionsWithEditor);
		// @ts-expect-error with a boolean option, the result may not contain an editor
		const _editorFromOptionsWithEditor = this.parse(code, _optionsWithEditor).codeEditor;
		const _programWithoutEditor: rollup.ast.Program = this.parse(code, {
			codeEditor: false,
			jsx: true
		});
		// @ts-expect-error without the option, parse returns the AST
		const _missingEditor: rollup.CodeEditor = this.parse(code).codeEditor;
		// @ts-expect-error an unknown option on its own is rejected
		const _typoOption = this.parse(code, { asnyc: true });
		// @ts-expect-error an unknown option next to a valid one is rejected as well
		const _typoNextToValidOption = this.parse(code, { asnyc: true, jsx: true });
		// @ts-expect-error ParseOptions does not allow async, also next to a valid one
		parseAst(code, { async: false, jsx: true });
		// @ts-expect-error the original code cannot be changed
		codeEditor.original = code;
		return { code: codeEditor.toString(), map: codeEditor.generateMap() };
	}
};

const _lazyParseResult = parseLazyAst('const value = 1;', { codeEditor: true });
const _lazyCodeEditor: rollup.CodeEditor = _lazyParseResult.codeEditor;
const _lazyProgram: rollup.ast.LazyNode<rollup.ast.Program> = _lazyParseResult.ast;
const _lazyProgramWithoutEditor: rollup.ast.LazyNode<rollup.ast.Program> =
	parseLazyAst('const value = 1;');

const _programFromParseAst: rollup.ast.Program = parseAst('const value = 1;');
const _editorFromParseAst: rollup.CodeEditor = parseAst('const value = 1;', {
	codeEditor: true
}).codeEditor;
const forwardedLazyParseResult = parseLazyAst('const value = 1;', {
	codeEditor: Math.random() > 0.5
});
const _lazyParseResultWithForwardedOption: rollup.ParseResult<
	rollup.ast.LazyNode<rollup.ast.Program>
> = forwardedLazyParseResult;
// @ts-expect-error with a boolean option, the result may not only be the lazy AST
const _lazyProgramFromForwardedOption: rollup.ast.LazyNode<rollup.ast.Program> =
	forwardedLazyParseResult;
const _pendingProgramFromParseAstAsync: Promise<rollup.ast.Program> =
	parseAstAsync('const value = 1;');
// @ts-expect-error parseAstAsync only resolves to the program
const _programFromParseAstAsync: rollup.ast.Program = parseAstAsync('const value = 1;');
