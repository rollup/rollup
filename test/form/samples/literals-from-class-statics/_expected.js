log("t");
log("x");

class Deopt {
  static z = false;
}
unknown(Deopt);
if (Deopt.z) log("z");
