import type ExternalModule from './ExternalModule';
import type { ModuleInfo, NormalizedOutputOptions } from './rollup/types';
import { escapeId } from './utils/escapeId';
import type { GenerateCodeSnippets } from './utils/generateCodeSnippets';
import { normalize, relative } from './utils/path';
import { getImportPath } from './utils/relativeId';

export default class ExternalChunk {
	defaultVariableName = '';
	id: string;
	namespaceVariableName = '';
	suggestedVariableName: string;
	variableName = '';

	private fileName: string | null = null;
	private importAttributes: string | null = null;
	public readonly moduleInfo: ModuleInfo;
	private renormalizeRenderPath: boolean;

	constructor(
		module: ExternalModule,
		private options: NormalizedOutputOptions,
		private inputBase: string
	) {
		this.id = module.id;
		this.moduleInfo = module.info;
		this.renormalizeRenderPath = module.renormalizeRenderPath;
		this.suggestedVariableName = module.suggestedVariableName;
	}

	get moduleSideEffects(): boolean | 'no-treeshake' {
		return this.moduleInfo.moduleSideEffects;
	}

	getFileName(): string {
		if (this.fileName) {
			return this.fileName;
		}
		const { paths } = this.options;
		const rawId = this.moduleInfo.rawId;
		return (this.fileName =
			(typeof paths === 'function'
				? paths(rawId, {
						attributes: this.moduleInfo.attributes
					})
				: Object.hasOwn(paths, rawId) && paths[rawId]) ||
			(this.renormalizeRenderPath ? normalize(relative(this.inputBase, rawId)) : rawId));
	}

	getImportAttributes(snippets: GenerateCodeSnippets): string | null {
		return (this.importAttributes ||= formatAttributes(
			['es', 'cjs'].includes(this.options.format) &&
				this.options.externalImportAttributes &&
				this.moduleInfo.attributes,
			snippets
		));
	}

	getImportPath(importer: string): string {
		return escapeId(
			this.renormalizeRenderPath
				? getImportPath(importer, this.getFileName(), this.options.format === 'amd', false)
				: this.getFileName()
		);
	}
}

export function formatAttributes(
	attributes: Record<string, string> | null | void | false,
	{ getObject }: GenerateCodeSnippets
): string | null {
	if (!attributes) {
		return null;
	}
	const assertionEntries: [key: string, value: string][] = Object.entries(attributes).map(
		([key, value]) => [key, JSON.stringify(value)]
	);
	if (assertionEntries.length > 0) {
		return getObject(assertionEntries, { lineBreakIndent: null });
	}
	return null;
}
