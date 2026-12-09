if ({ a: observe() }?.a && false) {}
if ({ a: observe() }.a++ && false) {}
if (function () { return observe(); }`` && false) {}
if (function () { return observe(); }?.() && false) {}
if (class { static { observe(); } }?.name && false) {}
