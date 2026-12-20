const Before = { default: @decorator
class {} }.default;

const After = { default: @decorator
class {} }.default;

({ default: @decorator
class {} });

console.log(Before, After);
