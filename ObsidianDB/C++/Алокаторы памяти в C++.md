
Выделют 5 базовых типов алокаторов:
* Arena (Linear / Bump) - 
* Pool (Block)
* Free List
* Buddy
* Slab

### Какие преимущества есть у стандартного `std::allocator` в `std::vector`?

`std::allocator` внутри `std::vector` имеет ряд преимуществ:
- Выделение памяти непрерывным куском, это позволяет блок памяти полностью или практически полностью згрузить в кеш L1/L2/L3
- Заранее вызванный `reserve` может вообще аллокация памяти до минимума
Когда возможно прибегнуть к кастомному алокатору: 
* Особые трбования к самой памяти -  вектор должен жыть в shared memory или иметь опредленное выравнивание

Минимально работающий алокатор без состояния в C++ выглядит так:
```C++
template <typename T>
struct SimpleAllocator {
    using value_type = T;

    SimpleAllocator() = default;

    template <typename U>
    SimpleAllocator(const SimpleAllocator<U>&) noexcept {}

    T* allocate(std::size_t n) {
        return static_cast<T*>(::operator new(n * sizeof(T)));
    }

    void deallocate(T* p, std::size_t) noexcept {
        ::operator delete(p);
    }
};

template <typename T, typename U>
bool operator==(const SimpleAllocator<T>&, const SimpleAllocator<U>&) noexcept {
    return true;
}

template <typename T, typename U>
bool operator!=(const SimpleAllocator<T>&, const SimpleAllocator<U>&) noexcept {
    return false;
}
```

1) Зачем операторы `operator!=` и `operator==`
Эти операторы служат ответом на вопрос: "может ли аллокатор `a1` освободить память, которую выделил аллокатор `a2`". Для 
2) Зчем нужен копирубщий конструктор `SimpleAllocator(const SimpleAllocator<U>&)`


Стратегия POCMA (`propagate_on_container_move_assignment`) (`v1 = std::move(v2)`)
Если true, то контейнер v1 разрешает заменить свой аллокатор на аллокатор из v2. Освобождает память из arena1, перевешивает указатель на данные v2 и перемещает сам аллоктор v2 в себя.
- O(1)
- noexcept

Если false (по умолчанию в `std::vector`), то протсо так забрать память мы не можем, необходимо убедиться, что алокаторы равны между собой (то есть смотрят на одну и ту же арену). Если `v1.get_allocator() == v2.get_allocator()`, то v1 может украсть память у v2, потому что он знает как ее осовобождать, если же нет, то v1 вынужден выделить блок памяти в свой area и поэлементно переместить туа элементы (может сломаться на std::bad_alloc)

Стратегия POCCA (`propagate_on_container_copy_assignment`) (`v1 = v2`)



```C++
#include <cstddef>
#include <memory>
#include <new>

class Arena {

private:
  char *buffer_;
  std::size_t capacity_;
  std::size_t offset_ = 0;

public:
  explicit Arena(std::size_t capacity)
      : buffer_(static_cast<char *>(::operator new(capacity))),
        capacity_(capacity) {}

  ~Arena() { ::operator delete(buffer_); }

  void *allocate(std::size_t bytes, std::size_t alignment) {

    // Получаем текущую свободную позицию
    void *current = buffer_ + offset_;

    // Вычисляем общее доступное простарнство
    std::size_t space = capacity_ - offset_;

    // TODO
    if (!std::align(alignment, bytes, current, space)) {
      throw std::bad_alloc();
    }

    // Обновляем offset
    offset_ = (static_cast<char *>(current) - buffer_) + bytes;

    return current;
  }

  void reset() { offset_ = 0; }

  std::size_t used() { return offset_; }
};
```

```
#include <limits>
#include <type_traits>
template <typename T>
class ArenaAllocator {
    Arena* arena_;
    template <typename U>
    friend class ArenaAllocator;
public:
    using value_type = T;
    // Разрешаем перемещать и менять аллокатор вместе с контейнером
    using propagate_on_container_move_assignment = std::true_type;
    using propagate_on_container_swap = std::true_type;
    explicit ArenaAllocator(Arena& arena) noexcept : arena_(&arena) {}
    template <typename U>
    ArenaAllocator(const ArenaAllocator<U>& other) noexcept
        : arena_(other.arena_) {}
    T* allocate(std::size_t n) {
        if (n > std::numeric_limits<std::size_t>::max() / sizeof(T)) {
            throw std::bad_array_new_length();
        }
        return static_cast<T*>(arena_->allocate(n * sizeof(T), alignof(T)));
    }
    void deallocate(T*, std::size_t) noexcept {
        // В линейной арене отдельные блоки не освобождаются
    }
    template <typename U>
    bool operator==(const ArenaAllocator<U>& other) const noexcept {
        return arena_ == other.arena_;
    }
    template <typename U>
    bool operator!=(const ArenaAllocator<U>& other) const noexcept {
        return arena_ != other.arena_;
    }
};
```



#### Чем оличается `new T(...)` от `::operator new(size)`

| Характеристика        | Выражение `new T(...)`                                    | Функция `::operator new(size)`                  |
| --------------------- | --------------------------------------------------------- | ----------------------------------------------- |
| Что делает            | 1) Выделяет сырую память  <br>2) Вызывает конструктор `T` | **Только** выделяет сырую память (как `malloc`) |
| Возвращаемый тип      | `T*` (готовый живой объект)                               | `void*` (сырые неинициализированные байты)      |
| Вызывает конструктор? | Да                                                        | Нет                                             |
| Можно ли перегрузить? | Нет (это встроенный оператор языка)                       | Да (это обычная функция)                        |
| 

Важная особенность `::operator new(size)` - выбрасывание исключения при нехватке памяти, в отличии от `std::malloc`, который возвращает `nullptr`


### `std::allocate` в стандартной библиотке STD

Рассмотрим стандартную реализацию класса `std::allocate`, которая позволит нам понять, какие есть недостатки стандартного аллокатора.

Стандартный аллокатор представляет из себя `stateless`-класс (`stateless` - без хранения состояния, `statefull` - с хранением состояния):

```C++
template <typename T>
class ExampleSTLAllocator {
public:
    using value_type = T;
    using propagate_on_container_move_assignment = std::true_type;
    using is_always_equal = std::true_type;

    ExampleSTLAllocator() = default;

    template <typename U>
    ExampleSTLAllocator(const ExampleSTLAllocator<U>&) noexcept {}

    [[nodiscard]] T* allocate(std::size_t n) {
        if (n > std::numeric_limits<std::size_t>::max() / sizeof(T)) {
            throw std::bad_array_new_length();
        }
        return static_cast<T*>(::operator new(n * sizeof(T)));
    }

    void deallocate(T* ptr, std::size_t n) noexcept {
        ::operator delete(ptr, n * sizeof(T));
    }

    template <typename U>
    bool operator==(const ExampleSTLAllocator<U>&) const noexcept {
        return true;
    }

    template <typename U>
    bool operator!=(const ExampleSTLAllocator<U>&) const noexcept {
        return false;
    }
};
```

Данный аллокатор используется во всех стандартных контейнерах (кроме полиморфных). Мы видим, что "под капотом" вызывается стандратный `::operator new` и `::operator delete`, внтури этих методов работает `malloc` (`ptmalloc/jemalloc`), который также запрашивает блоки памяти. Но 
