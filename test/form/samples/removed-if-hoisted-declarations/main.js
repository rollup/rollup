const debug = false;

if (debug) var inProgram = 1;
console.log(inProgram);

{
	if (debug) var inBlock = 1;
	console.log(inBlock);
}

switch (globalThis.value) {
	case 1:
		if (debug) var inSwitchCase = 1;
		console.log(inSwitchCase);
}

(class {
	static {
		if (debug) var inStaticBlock = 1;
		console.log(inStaticBlock);
	}
});

for (const value of [1, 2]) if (debug) var inLoop = value;
console.log(inLoop);

for (const value of [1, 2])
	if (debug) var inConsequent = value;
	else console.log(value);
console.log(inConsequent);

for (const value of [1, 2])
	if (!debug);
	else var inAlternate = value;
console.log(inAlternate);
