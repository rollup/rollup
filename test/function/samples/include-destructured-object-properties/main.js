const roles = ['admin'];

const { isAdmin } = { isAdmin: roles.includes('admin') };
if (!isAdmin) assert.fail('call argument');

const {
	nested: { isEditor }
} = { nested: { isEditor: roles.concat('editor').includes('editor') } };
if (!isEditor) assert.fail('nested property');

const { fromGetter } = {
	get fromGetter() {
		return roles.includes('admin');
	}
};
if (!fromGetter) assert.fail('getter');
