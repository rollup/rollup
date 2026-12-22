module.exports = defineTest({
	description: 'retains an object with an unknown computed getter key, as converting the key can have side effects',
	options: { external: ['external'] }
});
