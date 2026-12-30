const data = { handled: false };
const target = new EventTarget();
target.addEventListener('message', event => {
	event.data.handled = true;
});
target.dispatchEvent(new MessageEvent('message', { data }));

if (!data.handled) assert.fail('Expected the message listener to mark the payload as handled');
