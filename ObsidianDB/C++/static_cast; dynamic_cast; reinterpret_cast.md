
## static_cast

static_cast работает толкьо на этапе компиляции (0-runtime-cost).
static_cast скомпилируется если компилятору известно заранее преобразование:
* неявное преобразование - `int -> double`
* upcast/downcast указателей -> `Derived* -> Base*` и `Base* -> Derived*`
* upcast/downcast ссылок -> `Derived& -> Base&` и `Base& -> Derived&`
* enum -> целочисленные