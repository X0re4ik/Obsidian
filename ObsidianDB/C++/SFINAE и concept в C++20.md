# SFINAE и концепты в C++20

## SFINAE и эпоха до C++20

**SFINAE** (*Substitution Failure Is Not An Error*) — это правило C++, которое делает возможным следующее: когда компилятор пытается подставить аргументы шаблона и терпит неудачу, он просто отбрасывает эту перегрузку вместо того, чтобы выдать ошибку.

`std::enable_if<Условие, Тип>` — инструмент, использующий это правило: при истинном условии в нём есть `::type` (по умолчанию `void`), при ложном его нет, поэтому перегрузка отбрасывается.

#### Пример: ограничение функции целочисленными типами

*Функция `only_integer` принимает только целочисленные аргументы.*

```cpp
template <
    typename T,
    std::enable_if_t<std::is_integral_v<T>, bool> = true
>
void only_integer(T t) {
    std::cout << t << '\n';
}

int main() {
    only_integer(1);
    only_integer(1.1);  // Ошибка компиляции
    return 0;
}
```

`std::enable_if_t<std::is_integral_v<T>, bool> = true` — это шаблонный параметр типа `bool` со значением по умолчанию `true`. Его тип существует, только если `T` целочисленный. Иначе подстановка не удаётся, и перегрузка исключается из кандидатов (SFINAE).

## Концепты

Концепты — именованные требования к аргументам шаблона, проверяемые при компиляции. Для конкретного типа `T` выражение `MyConcept<T>` даёт `true` или `false`.

### Объявление концепта

```cpp
template <typename T>
concept Имя = Условие;
```

### Requires-выражения

Концепты поддерживают `requires`-выражения:

```cpp
template <typename T>
concept Addable = requires(T a, T b) {
    a + b;
};
```

> Для типа `T` выражение `a + b` должно быть корректным.

#### Пример: концепт `HasSize`

*Напиши концепт `HasSize`, который проверяет, что у объекта типа `T`, доступного через `const T&`, можно вызвать `.size()`.*

**Ответ:**

```cpp
template <typename T>
concept HasSize = requires(const T& t) {
    t.size();
};
```

### Проверка возвращаемого типа

Внутри `requires` можно указывать не только доступные операции, но и возвращаемый тип этих операций:

```cpp
template <typename T>
concept HasSize = requires(const T& t) {
    { t.size() } -> std::convertible_to<std::size_t>;
};
```

### Объединение концептов

Концепты можно объединять между собой, строя более сложные требования:

```cpp
template <typename T>
concept SizedAndEmpty = HasSize<T> && requires(const T& t) {
    { t.empty() } -> std::convertible_to<bool>;
};
```

### Проверка вложенных типов

Концепты умеют определять наличие вложенных типов:

```cpp
template <typename T>
concept HasValueType = requires(const T& t) {
    typename T::value_type;
};
```

#### Пример: концепт для простого самописного контейнера

```cpp
template <typename T>
concept HasSize = requires(const T& t) {
    { t.size() } -> std::convertible_to<std::size_t>;
};

template <typename T>
concept SizedAndEmpty = HasSize<T> && requires(const T& t) {
    { t.empty() } -> std::convertible_to<bool>;
};

template <typename T>
concept HasValueType = requires(const T& t) {
    typename T::value_type;
};

template <typename T>
concept ContainerLike = HasSize<T> && HasValueType<T> && requires(T& t) {
    { t.begin() } -> std::same_as<typename T::value_type*>;
    { t.end() } -> std::same_as<typename T::value_type*>;
};
```

### Популярные концепты из стандартной библиотеки

| Концепт | Что проверяет | Пример |
| --- | --- | --- |
| `std::same_as<T, U>` | Точное совпадение типов | `std::same_as<int, int>` → `true` |
| `std::convertible_to<From, To>` | Возможность неявного и явного преобразования | `std::convertible_to<int, double>` → `true` |
| `std::integral<T>` | Принадлежность к целочисленным типам, включая `bool` и `char` | `std::integral<double>` → `false` |
| `std::derived_from<Derived, Base>` | Публичное однозначное наследование либо совпадение классов | `std::derived_from<Child, Base>` |
| `std::invocable<F, Args...>` | Возможность вызвать `F` с аргументами типов `Args...` | `std::invocable<decltype(square), int>` |
