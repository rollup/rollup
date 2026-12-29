if ({ a: observe() }?.a && false) {}
if ({ a: observe() }.a++ && false) {}
if (function () { return observe(); }`` && false) {}
if (function () { return observe(); }?.() && false) {}
if (class { static { observe(); } }?.name && false) {}
if ({ set x(v) { observe(v); } }.x = 1, false) {}
