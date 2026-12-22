module.exports = defineTest({
	description: 'retains objects with unknown computed setter keys, as converting the key can have side effects',
	options: { external: ['external'] }
});
