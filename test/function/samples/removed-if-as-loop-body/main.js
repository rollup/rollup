import { debug } from './config.js';

export const log = [];
export let count = 0;
const next = () => ++count % 3 !== 0;
const getNames = () => {
	count += 3;
	return { a: 1, b: 2 };
};

for (const name of ['a', 'b']) if (debug) log.push(name);
log.push('for-of');

for (const name in getNames()) if (debug) log.push(name);
log.push('for-in');

for (; next();) if (debug) log.push('unused');
log.push('for');

while (next()) if (debug) log.push('unused');
log.push('while');

do if (debug) log.push('unused');
while (next());
log.push('do-while');

for (const name of ['a', 'b'])
	if (!debug);
	else log.push(name);
log.push('removed else');

for (const name of ['a', 'b'])
	if (debug) log.push('unused');
	else log.push(name);
log.push('included else');

for (const name of ['a', 'b']) label: if (debug) log.push(name);
log.push('label');
