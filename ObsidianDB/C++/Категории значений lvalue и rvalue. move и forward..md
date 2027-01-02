---
sr_due: 2027-01-03
sr_last: 2027-01-02
sr_interval: 1
sr_stage: 1
sr_reps: 2
sr_lapses: 0
sr_status: review
---

# Категории значений lvalue и rvalue. `std::move` и `std::forward`

Каждое выражение в C++ характеризуется двумя независимыми свойствами: [типом](https://ru.cppreference.com/w/cpp/language/type) и [категорией значения](https://ru.cppreference.com/w/cpp/language/value_category). Выражение относится ровно к одной из трёх основных категорий: `lvalue`, `xvalue` или `prvalue`. Категории `glvalue` и `rvalue` являются обобщёнными.

## Иерархия категорий значений

```text
                       expression
                      /          \
                 glvalue         rvalue
                /      \        /      \
             lvalue   xvalue  prvalue  xvalue
```

- `glvalue` (*generalized lvalue*) — выражение, которое имеет идентичность: обозначает объект, функцию или битовое поле. Сюда входят `lvalue` и `xvalue`.
- `rvalue` — обобщённая категория, которая включает `prvalue` и `xvalue` и позволяет участвовать в выборе семантики перемещения.
- `prvalue` (*pure rvalue*) — «чистое» значение без идентичности объекта до материализации.
- `xvalue` (*expiring value*) — выражение с идентичностью объекта, ресурсы которого можно переместить.

Одно и то же `xvalue` одновременно входит в `glvalue` и `rvalue`, поэтому на схеме оно встречается дважды.

## lvalue

Наиболее типичные примеры `lvalue`:

- имя переменной или функции, в том числе имя переменной типа `T&&`;
- встроенная операция индексирования `a[n]`;
- встроенный префиксный инкремент `++a`;
- разыменование встроенного указателя `*ptr`;
- доступ к нестатическому полю `a.m`, если `a` — `lvalue`;
- строковые литералы, например `"Hello, world!"`.

Свойства `lvalue`:

- адрес обозначаемого объекта обычно можно получить встроенным оператором `&`;
- изменяемое `lvalue` может быть левым операндом встроенного присваивания, если сам тип допускает присваивание;
- `lvalue` может инициализировать lvalue-ссылку с учётом квалификаторов `const` и `volatile`.

### Пример: адрес результата выражения

*Функция, возвращающая lvalue-ссылку, позволяет получить адрес поля. Для временного объекта это сделать нельзя.*

```cpp
User& make_user_ref(User& user) {
    return user;
}

User make_user() {
    return {"Anton"};
}

int main() {
    User user{"Anton"};

    std::cout << &(make_user_ref(user).name); // OK
    std::cout << &(make_user().name);         // ошибка компиляции
}
```

Константная lvalue-ссылка также может привязываться к `rvalue`:

```cpp
const User& user = make_user();
```

В этом случае время жизни временного объекта продлевается до конца времени жизни ссылки `user`. Однако продление времени жизни действует не во всех контекстах: например, оно не спасёт ссылку на временный объект, возвращённую из функции.

## prvalue

Наиболее типичные примеры `prvalue`:

- встроенный постфиксный инкремент `a++`;
- результат большинства встроенных арифметических операций, например `a + b`;
- литералы, кроме строковых: `true`, `42`, `3.14`;
- вызов функции, возвращаемый тип которой не является ссылкой;
- приведение к нессылочному типу: `static_cast<double>(x)`, `(int)42`;
- выражения создания временных объектов, например `std::string{"text"}`;
- указатель `this`.

До материализации `prvalue` не обозначает объект с сохраняемой идентичностью, а представляет значение или инициализатор объекта. Поэтому встроенный оператор `&` нельзя применить, например, к выражению `42`.

### Пример: сравнение lvalue и prvalue

```cpp
User& make_user_ref(User& user) {
    return user;
}

User make_user() {
    return {"Anton"};
}

void example(User& user) {
    make_user_ref(user); // вызов функции, возвращающей User&, — lvalue
    make_user();         // вызов функции, возвращающей User, — prvalue
}
```

## xvalue

Наиболее типичные примеры `xvalue`:

- вызов функции, возвращающей rvalue-ссылку на объект, например `std::move(x)`;
- приведение выражения к rvalue-ссылке на объект: `static_cast<T&&>(x)`;
- доступ к нестатическому полю объекта через `rvalue`, например `std::move(user).name`.

`xvalue` продолжает обозначать существующий объект, но разрешает выбрать операцию перемещения. Само превращение выражения в `xvalue` объект не изменяет.

## `std::move` и `std::forward`

`std::move` и `std::forward` ничего не перемещают. Это функции, которые выполняют приведение типа и тем самым задают категорию значения результата. Само перемещение выполняют конструктор перемещения или оператор присваивания перемещением.

Выражение `lvalue` обычно приводит к выбору копирующей перегрузки, а `prvalue` или `xvalue` позволяет выбрать перегрузку для `T&&`. Однако наличие `rvalue` не гарантирует перемещение: если подходящей move-перегрузки нет, может быть вызвано копирование через `const T&`, а для `prvalue` также применяются правила гарантированного исключения копирования.

### Проверка категории через `decltype` и `<type_traits>`

Категорию выражения можно косвенно проверить на этапе компиляции через `decltype` и типажи `std::is_lvalue_reference_v` и `std::is_rvalue_reference_v`.

```cpp
#include <type_traits>
#include <utility>

int main() {
    int value = 10;

    static_assert(std::is_same_v<decltype(value), int>);
    static_assert(std::is_lvalue_reference_v<decltype((value))>);
    static_assert(std::is_rvalue_reference_v<decltype(std::move(value))>);
    static_assert(!std::is_reference_v<decltype(value + 1)>);
}
```

`decltype` работает в двух режимах:

- `decltype(x)`, где `x` — незаключённое в скобки имя переменной, возвращает объявленный тип сущности;
- `decltype((x))` и `decltype` от других выражений возвращают тип с учётом категории значения.

Для выражения типа `T` действует следующее соответствие:

| Категория выражения | Результат `decltype((expr))` |
| --- | --- |
| `lvalue` | `T&` |
| `xvalue` | `T&&` |
| `prvalue` | `T` |

```cpp
int x = 0;
int&& r = 1;

using XDeclared = decltype(x);     // int: объявленный тип x
using XExpression = decltype((x)); // int&: выражение x — lvalue
using RDeclared = decltype(r);     // int&&: объявленный тип r
using RExpression = decltype((r)); // int&: выражение r — lvalue
```

Важно различать **тип переменной** и **категорию выражения**. Переменная `r` имеет тип `int&&`, но её имя в выражении остаётся `lvalue`.

### Forwarding reference

Параметр вида `T&&` является *forwarding reference* только тогда, когда `T` выводится для этого параметра в шаблоне. Такой параметр принимает аргумент любой категории, а выведенный `T` сохраняет информацию о том, был исходный аргумент `lvalue` или `rvalue`.

```cpp
template <typename T>
void f(T&& value);       // forwarding reference

void g(std::string&& s); // обычная rvalue-ссылка, не forwarding reference
```

Параметр `const T&&` также не является forwarding reference.

### `std::move`

`std::move` приводит выражение объектного типа к `xvalue`.

Упрощённая реализация:

```cpp
template <typename T>
constexpr std::remove_reference_t<T>&& move(T&& value) noexcept {
    return static_cast<std::remove_reference_t<T>&&>(value);
}
```

`std::remove_reference_t<T>` удаляет ссылку из `T`, после чего добавляется `&&`. Поэтому возвращаемый тип всегда имеет вид `U&&`, независимо от того, получила функция `lvalue` или `rvalue`.

```cpp
int x = 10;

std::move(x);     // lvalue  -> xvalue
std::move(10);    // prvalue -> xvalue
std::move(x + 1); // prvalue -> xvalue
```

Например, при вызове `std::move(x)` для `int x` шаблонный параметр `T` выводится как `int&`. После `remove_reference_t<T>` остаётся `int`, поэтому выполняется `static_cast<int&&>(x)`.

### `std::forward`

`std::forward<T>(value)` условно приводит выражение к `T&&` и таким образом восстанавливает категорию исходного аргумента, закодированную в `T`.

Упрощённая основная перегрузка выглядит так:

```cpp
template <typename T>
constexpr T&& forward(std::remove_reference_t<T>& value) noexcept {
    return static_cast<T&&>(value);
}
```

| Переданный в `std::forward` тип `T` | Тип результата | Категория результата |
| --- | --- | --- |
| `U&` | `U&` | `lvalue` |
| `U` | `U&&` | `xvalue` |
| `U&&` | `U&&` | `xvalue` |

В отличие от `std::move`, `std::forward<T>` превращает выражение в `xvalue` только тогда, когда исходный аргумент был `rvalue` и `T` не является lvalue-ссылкой.

### Вывод `T` для forwarding reference

Рассмотрим шаблон:

```cpp
template <typename T>
void f(T&& value);
```

Пусть аргумент имеет тип `A` с учётом `const` и `volatile`. Тогда:

| Категория аргумента | Выведенный `T` | Тип параметра после подстановки |
| --- | --- | --- |
| `lvalue` | `A&` | `A& &&`, которое сворачивается в `A&` |
| `rvalue` | `A` | `A&&` |

При подстановке ссылок применяется *reference collapsing* — свёртывание ссылок:

```text
&  + &  -> &
&  + && -> &
&& + &  -> &
&& + && -> &&
```

Иными словами, если хотя бы одна из ссылок является lvalue-ссылкой, результатом будет lvalue-ссылка.

### Пример: передача исходной категории аргумента

*Шаблон `k` передаёт аргумент в `h`, сохраняя его исходную категорию через `std::forward<T>`.*

```cpp
#include <string>
#include <utility>

void h(std::string&);
void h(std::string&&);

template <typename T>
void k(T&& p) {
    h(std::forward<T>(p));
}

int main() {
    std::string s = "hi";

    k(s);                 // lvalue
    k(std::string{"x"}); // rvalue
}
```

#### Вызов `k(s)`

Аргумент `s` — `lvalue`, поэтому:

- `T = std::string&`;
- после свёртывания ссылок параметр `p` имеет тип `std::string&`.

Тогда `std::forward<T>(p)` эквивалентен:

```cpp
static_cast<std::string& &&>(p);
// после свёртывания:
static_cast<std::string&>(p);
```

Результат остаётся `lvalue`, поэтому выбирается перегрузка `h(std::string&)`.

#### Вызов `k(std::string{"x"})`

Аргумент — `prvalue`, поэтому:

- `T = std::string`;
- параметр `p` имеет тип `std::string&&`.

При этом выражение `p` внутри функции само по себе является `lvalue`, потому что `p` — именованная переменная. `std::forward<T>(p)` эквивалентен:

```cpp
static_cast<std::string&&>(p);
```

Результат становится `xvalue`, поэтому выбирается перегрузка `h(std::string&&)`.

Без `std::forward` вызов `h(p)` в обоих случаях выбрал бы `h(std::string&)`, поскольку именованный параметр `p` всегда используется в выражении как `lvalue`.
