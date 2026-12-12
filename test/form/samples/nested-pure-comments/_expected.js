// Sequence expression
(keep());
keep();
const foo = (/*@__PURE__*/keep());

// Conditional expression
(keep());
keep();

// Logical expression
(keep());
keep();

// Binary expression
(keep() / 1);
1  / keep();

export { foo };
