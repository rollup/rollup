({ a: observe() })?.a;
({ a: observe() }).a++;
(function () { return observe(); })``;
(function () { return observe(); })?.();
(class { static { observe(); } })?.name;
