
## SFINAE и эпоха до C++20

SFINAE (Substitution Failure Is Not An Error) - это правило C++, которое делает возможным: когда компилятор пытается подставить аргументы шаблона и терпит неудачу, он просто отбрасывает эту перегрузку вместо того, чтобы выдать ошибку.

std::enable_if<Условие, Тип> — инструмент, использующий это правило: при истинном условии в нём есть ::type (по умолчанию void), при ложном его нет, поэтому перегрузка отбрасывается.

**Пример**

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

`std::enable_if_t<std::is_integral_v<T>, bool> = true` — это шаблонный параметр типа bool со значением по умолчанию true. Его тип существует только если T целочисленный. Иначе подстановка не удаётся, и перегрузка исключается из кандидатов (SFINAE).

# Концепты

Концепты - именованные требования к аргументам шаблона, проверяемое при компиляции. Для конкретного типа T выражение `MyConcept<T>` даёт `true` или `false`

```cpp
template<typename T>
concept Имя = Условие;
```

Концепты поддерживают requires-выражения
```cpp
template <typename T>
concept Addable = requires(T a, T b) {
    a + b;
};
```

>Для типа T выражение a + b должно быть корректным

**Пример**
Напиши концепт `HasSize`, который проверяет, что у объекта типа `T`, доступного через `const T&`, можно вызвать `.size()`.
**Ответ:**
```cpp
template<typename T> concept HasSize = requires(const T& t) { t.size(); };
```

Внтури requires можно указывать не только доступные операции, но и возвращаемый тип этих операций:
```cpp
template <typename T>
concept HasSize = requires(const T& t) {
	{t.size()}->std::convertible_to<std::size_t>;
};
```

Концепты можно объеденять между собой, таким образом строитьбольшие цепочки концептов

```cpp
template <typename T>
concept SizedAndEmpty = HasSize<T> && requires(const T& t) {
	{t.empty()}->std::convertible_to<bool>;
};
```


Концепты умееют опредлять наличие вложенных типов
```cpp
template <typename T>
concept HasValueType = requires(const T& t) {
	typename T::value_type;
};
```


