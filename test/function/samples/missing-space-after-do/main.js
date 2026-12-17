let result = '';
let count = 0;
function add(value) {
	result += value;
}

do!0?add('a'):add('b');while(++count < 2);
count = 0;
do!0&&add('c');while(++count < 2);
count = 0;
do!0,add('e');while(++count < 2);

assert.strictEqual(result, 'aaccee');
