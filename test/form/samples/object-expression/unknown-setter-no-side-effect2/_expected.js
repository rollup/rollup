import { unknown } from 'external';

({
	set [unknown](value) {}
});

const obj2 = {
	set [unknown](value) {
		console.log('effect');
	}
};

obj2[unknown] = true;
