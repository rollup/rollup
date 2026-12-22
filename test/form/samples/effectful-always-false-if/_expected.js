coin();

coin() && (observe());

if (outer)
	{ var hoisted; coin(); }
observe(hoisted);

/*#__PURE__*/ create() && observe();

/* comment with ( and ) */ (observe()) /* ) */;

observe();

condition;

condition ? (observe()) : (report());

(observe());

(report()) ;

coin() && (observe());

coin() // keep the line break
; observe();

coin() // keep the line break
; observe();
