var inProgram; 
console.log(inProgram);

{
	var inBlock; 
	console.log(inBlock);
}

switch (globalThis.value) {
	case 1:
		var inSwitchCase; 
		console.log(inSwitchCase);
}

(class {
	static {
		var inStaticBlock; 
		console.log(inStaticBlock);
	}
});

for (const value of [1, 2]) { var inLoop;  }
console.log(inLoop);

for (const value of [1, 2])
	{ var inConsequent; console.log(value); }
console.log(inConsequent);

for (const value of [1, 2])
	{ var inAlternate;  }
console.log(inAlternate);
