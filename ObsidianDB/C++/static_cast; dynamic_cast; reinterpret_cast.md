
## static_cast

static_cast работает толкьо на этапе компиляции (0-runtime-cost).
static_cast скомпилируется если компилятору известно заранее преобразование:
* неявное преобразование - `int -> double`
* upcast/downcast указателей -> `Derived* -> Base*` и `Base* -> Derived*`
* upcast/downcast ссылок -> `Derived& -> Base&` и `Base& -> Derived&`
* enum -> целочисленные типы
* `void* -> <T>*`

Отметим важные особенности static_cast:
* не кидает исключений (`std::bad_cast`), потому что работает исключительно на уровне компиляции
* upcast не приводит к UB, но downcast может привести к UB
```c++
Base* b = new Base();
Derived* d = static_cast<Derived*>(b); // UB
```
* Некоректное привидение объекта `void*` к типу - UB



## dynamic_cast

dynamic_cast работает только с полиморфными объектами (то есть имеющие хотя бы один virtual метод и общее наследование).

dynamic_cast умеет:
* upcast/downcast указателей -> `Derived* -> Base*` и `Base* -> Derived*`
* upcast/downcast ссылок -> `Derived& -> Base&` и `Base& -> Derived&`
* приводить тип к `<void*>`
Это специальная фишка данного метода кастования, которая позволяет сравнивать общую базу двух объектов
```C++
Base* b = new Base();
Derived1* d1 = new Derived1();
Derived2* d2 = new Derived2();

dynamic_cast<void*>(d1) == dynamic_cast<void*>(d2); // true
```
* Умеет выполнять crosscast
Главная особенность dynamic_cast - его работа с `RTTI`, он проверяет через `vtable` тип объекта и смотрит, сможет ли он произвести кастование

```C++
struct A {
    virtual ~A() = default;
    int a = 1;
};
struct B {
    virtual ~B() = default;
    int b = 2;
};
struct C : A, B {
    int c = 3;
};

// Пример 1
C obj;
A* pa = &obj;
B* pb1 = dynamic_cast<B*>(pa); // ОК

// Пример 1
A obj;
A* pa = &obj;
B* pb1 = dynamic_cast<B*>(pa); // nullptr

// Пример 1
A obj;
A& pa = obj;
B& pb1 = dynamic_cast<B&>(pa); // throw std::bad_cast
```

## reinterpret_cast

**strict aliasing** - это правило, которое говорит: компилятор вправе считать, что указатели (или ссылки) разных типов не указывают на одну и ту же память.
Одну и ту же память можно читать и писать через: `char*`, `unsigned char*` и `std::byte*`



## Кейсы

