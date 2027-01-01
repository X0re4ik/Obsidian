


SFINAE (Substitution Failure Is Not An Error) - это правило C++, которое делает возможным: когда компилятор пытается подставить аргументы шаблона и терпит неудачу, он просто отбрасывает эту перегрузку вместо того, чтобы выдать ошибку.

std::enable_if<Условие, Тип> — инструмент, использующий это правило: при истинном условии в нём есть ::type (по умолчанию void), при ложном его нет, поэтому перегрузка отбрасывается.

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

Рассмотрим детальней работу строчки `std::enable_if_t<std::is_integral_v<T>, bool> = true`. Если тип T соотсвуетсвует числу, то выставить тип bool = true, тогда будет сгенерирована перегрузка:

```cpp
template <typename T, bool = true>
void only_integer(T t) {
  std::cout << t << '\n';
}
```