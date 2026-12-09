/**
 * Validates the scopes of every sourcemap in a generated output directory against its
 * generated file.
 * @param {string} directory
 */
export function assertSourcemapScopesInDirectoryAreValid(directory: string): void;
/**
 * @param {{ names: string[], ranges?: string[], scopes?: (string | null)[] }} sourcemap
 */
export function decodeScopes({ names, ranges, scopes }: {
    names: string[];
    ranges?: string[];
    scopes?: (string | null)[];
}): {
    generatedRanges: {
        bindings: any;
        children: any[];
        definition: any;
        end: any;
        stackFrameType: string;
        start: {
            column: any;
            line: any;
        };
    }[];
    names: string[];
    originalScopes: {
        children: any[];
        end: any;
        isStackFrame: boolean;
        kind: any;
        name: any;
        start: {
            column: any;
            line: any;
        };
        variables: any[];
    }[][];
};
export function findScopeProblems(sourcemap: any, code: any): string[];
export function flattenScopes(rootScopes: any): any[];
export function getContainingChain(roots: any, position: any): any[];
