import type * as nodes from './node-unions';
import type * as NodeType from './NodeType';
import { NodeBase, onlyIncludeSelf } from './shared/Node';

export default class PrivateIdentifier extends NodeBase {
	declare parent: nodes.PrivateIdentifierParent;
	declare name: string;
	declare type: NodeType.tPrivateIdentifier;

	// "#name" and "name" are different members of the same class
	get propertyKey(): string {
		return `#${this.name}`;
	}
}

PrivateIdentifier.prototype.includeNode = onlyIncludeSelf;
