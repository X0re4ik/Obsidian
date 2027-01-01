# Введение в категории значений

Каждое значение в `C++` характеризуется двумя независимыми свойствами: _[тип](https://ru.cppreference.com/cpp/language/type "cpp/language/type")_ и категория значения. Каждое выраженеи может находиться **только в одном** из трёх категорий значений: prvalue, xvalue, lvalue


**Иерархия категорий значений:**
```text
							 expression
							 /         \
						glvalue       rvalue
						/    \        /    \
					lvalue   xvalue prvalue xvalue
```


Полный список `lvalue` значений перечислен [здесь](https://ru.cppreference.com/cpp/language/value_category), перечислим лишь наиболее типичные:
* Любое именованнное выражение. Если объект имеет название значит он `lvalue`, в т.ч. объекты параметра шаблона
* Идексирование `a[n]`
* Операции **пре**инкремента `++a` 
* Разыменование указателя `*ptr`
* Выражение элемента объект `a.m`, кроме случаев, когда `a` является `rvalue`, в т.с. `m` также является `rvalue`
* Строковые литералы `Hello Wolrd`
Свойства `lvalue`:
* Адресс `lvalue` можно получить встроенным оператором `&`
**Например**
```C++
User &make_user_ref() {
  User u{"Anton"};
  return u;
}

User make_user() {
  return {"Anton"};
}

int main() {
    std::cout << &(make_user_ref().name); // OK
    std::cout << &(make_user().name); // Compiler Error
}
```
* Изменяемое `lvalue` может использоваться, как левый операнд для любых операций
* `lvalue` может использоваться для инициализации ссылки на `lvalue`
* Константная ссылка на `lvalue` может привязываться к `rvalue`. При этом создаётся временный объект, и его время жизни продлевается до времени жизни ссылки


Полный список `prvalue` значений перечислен [здесь](https://ru.cppreference.com/cpp/language/value_category), перечислим лишь наиболее типичные:
* Операции **пост**инкремента `a++`
* Любые арифметические операции `a+b`
* Все литералы (кроме строковых) `true`, `43`
* Вызов функции, возвращаемый тип, которых не является ссылочным
**Например**
```C++
// lvalue
User &make_user_ref() {
  User u{"Anton"};
  return u;
}

// prvalue
User make_user() {
  return {"Anton"};
}
```
* Выражение приведения к не ссылочному типу: `static_cast<double>(x)`, `std::string{}`, `(int)42`
* Указатель `this`
Свойства `prvalue`:
* `prvalue` - это чистое знаачение, у него нет идентичности объекта, нет адреса, нет полимрфного поведения. Он либо вычисляется, либо материализуется в объект строго того типа, что записан в выражении
* `prvalue` не может быть полиморфным, потому что для полиморфизма необходима ссылка или указатель - `lvalue`

Полный список `xvalue` значений перечислен [здесь](https://ru.cppreference.com/cpp/language/value_category), перечислим лишь наиболее типичные:
* вызов функции или выражение перегруженного оператора, возвращаемым типом которых является ссылка rvalue на объект, например `std::move(x)`


# std::move и std::forward

std::move и std::forward ничего не перемещают, это только static_cast, который меняет категрию значения выражения. Само перемещение выполняет конструктор или оператор присвоения, который выбирает перегрузку по этой категории.

Общее правило: если объект типа lvalue, то выбирается перегрузка copy, если объект prvalue или xvalue - move перегрузка.

## Заметка

На этапе компиляции можно опредлить тип объекта при помощи библиотеки `<type_traits>` и методов `is_value_reference<decltype(T)>` и `is_rvalue_reference<decltype(T)>`.

```cpp
#include <memory>
#include <type_traits>

int main() {
  int lvalue = 10;
  int value = 10;
  static_assert(std::is_lvalue_reference<decltype((lvalue))>());
  static_assert(std::is_rvalue_reference<decltype((std::move(value)))>());
  return 0;
}
```

`decltype` умеет работать в двух режимах:

- `decltype(x)`, где `x` — просто имя (id-expression), возвращает объявленный тип сущности. Категория не учитывается.
- `decltype((x))` или `decltype(любое другое выражение)` возвращает тип выражения, скорректированный по категории.

```cpp
int x = 0;
int&& r = 1;

decltype(x)    // int     (объявленный тип x)
decltype((x))  // int&    (x как выражение — lvalue)
decltype(r)    // int&&   (объявленный тип r)
decltype((r))  // int&    (имя r — lvalue, хотя тип int&&)
```

## Forwarding reference и вывод T

`T&&` с выводимым `T` - это forwarding reference. Такой параметр принимает аргумент любой категории. Информация о категории аргумента сохраняется в самом `T`.

### std::move

`std::move` любой тип приводит к `U&&`.

```cpp
template<typename T>
constexpr std::remove_reference_t<T>&& move(T&& t) noexcept {
    return static_cast<std::remove_reference_t<T>&&>(t);
}
```

`std::remove_reference_t` любой тип приводит к `T`, далее добавляется `&&` и итоговый тип всега имеет вид `U&&`.

### std::forward

`std::forward` устроен чуть сложнее его задача сохранить категорию, с которой пришёл аргумент. Внешний шаблон всегда хранит категрию исходного аргумента. То есть

## Алгооритм вывода T

Берем тип выражения `expr`, это `A`. Ссылка у выражения отбрасывается. Запоминаем категорию lvalue/rvalue.

Дано: `template<class T> void f(P p);` и вызов `f(expr)`

### Шаг 1: Выяснеям данные об аргументе

- `A` - тип выражения `expr`. Ссылка отбрасывается
- Категория `expr` - lvalue/rvalue
- `const` остается в `A`

### Шаг 2: Опредление типа T

| Форма P | Правило вывода T |
|---|---|
| `T` | `T = A` без ссылки и без верхнего `const` |
| `T&` | `T = A` (`const` сохраняется). Принимает только lvalue |
| `T&&` | lvalue → `T = A&`; rvalue → `T = A` |

### Шаг 3: Подставляем T в P

Получаем тип параметра `p`. Если возникла ссылка на ссылку, то применяем схлопывание.

```cpp
void f(std::string&& t)
```

Не принимает lvalue

## Пример

Лучше всего понять работу опредленяи типа на примере

```cpp
template<class T>
void k(T&& p) { h(static_cast<T&&>(p)); }

void h(std::string&);
void h(std::string&&);

std::string s = "hi";
k(s);
k(std::string("x"));
```

### k(s)

`s` - lvalue объект, соотвествуенно по алгоритму в `k` будет следующее распредление:

- `T = std::string&`
- `p = std::string&` (`std::string& + && = std::string&`)

`static_cast<T&&>(p)`

Компилятор увидит эту команду так: `std::string& ++ && = std::string&`, то есть `static_cast<std::string&>`. Объект будет lvalue

Ищем перегрузку `h(std::string&)`, такая есть

### Второй кейс

`ёk(std::string("x"));`

rvalue объект, соотвеустенно по алгоритму в `k` ьудет следующее распредление

- `T = std::string`
- `p = std::string&&` (`std::string + && = std::string&&`)

`static_cast<T&&>(p)`

`static_cast<std::string + &&>(std::string&&)` привидет к xvalue объекту `std::string&&`

Ищем перегрузку `h(std::string&&)`, такая есть