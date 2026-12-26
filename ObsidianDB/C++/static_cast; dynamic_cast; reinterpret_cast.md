---
sr_due: 2026-12-27
sr_last: 2026-12-26
sr_interval: 1
sr_stage: 1
sr_reps: 1
sr_lapses: 0
sr_status: review
---

## static_cast

`static_cast` работает только на этапе компиляции (0-runtime-cost).

`static_cast` скомпилируется, если компилятору заранее известно преобразование:

* неявное преобразование — `int -> double`;
* upcast/downcast указателей — `Derived* -> Base*` и `Base* -> Derived*`;
* upcast/downcast ссылок — `Derived& -> Base&` и `Base& -> Derived&`;
* enum -> целочисленные типы;
* `void* -> <T>*`.

Отметим важные особенности `static_cast`:

* не кидает исключений (`std::bad_cast`), потому что работает исключительно на уровне компиляции;
* upcast не приводит к UB, но downcast может привести к UB.

**Пример:**

```c++
Base* b = new Base();
Derived* d = static_cast<Derived*>(b); // UB
```

* Некорректное приведение объекта `void*` к типу — UB.

### Ловушка: двойной каст через void* и множественное наследование

**Пример:**

```C++
struct A { int a = 1; };
struct B { int b = 2; };
struct C : A, B { int c = 3; };
C obj;
// В памяти (пример с адреса 0x1000):
// 0x1000: A::a = 1
// 0x1004: B::b = 2
// 0x1008: C::c = 3
void* vp = &obj; // 0x1000, информация о типе C стёрта
// ❌ Ошибка (UB): компилятор не знает, что внутри C, и НЕ сдвигает адрес
B* pb_bad = static_cast(vp); // 0x1000 -> pb_bad->b прочитает A::a (1) вместо B::b (2)
// Правильно: сначала восстановить точный исходный тип C*, потом upcast к B*
B* pb_ok = static_cast(static_cast(vp)); // 0x1004 -> B::b == 2
```

**Правило:** из `void*` можно доставать *только тот же самый тип*, который туда положили.

## dynamic_cast

`dynamic_cast` работает только с полиморфными объектами (то есть имеющими хотя бы один virtual-метод и общее наследование).

`dynamic_cast` умеет:

* upcast/downcast указателей — `Derived* -> Base*` и `Base* -> Derived*`;
* upcast/downcast ссылок — `Derived& -> Base&` и `Base& -> Derived&`;
* приводить тип к `<void*>`.

Это специальная фишка данного метода кастования, которая позволяет сравнивать общую базу двух объектов.

**Пример:**

```C++
Base* b = new Base();
Derived1* d1 = new Derived1();
Derived2* d2 = new Derived2();

dynamic_cast<void*>(d1) == dynamic_cast<void*>(d2); // true
```

* Умеет выполнять crosscast.

Главная особенность `dynamic_cast` — его работа с `RTTI`: он проверяет через `vtable` тип объекта и смотрит, сможет ли произвести кастование.

**Пример:**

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
B& pb1
= dynamic_cast<B&>(pa); // throw std::bad_cast
```

## reinterpret_cast

`reinterpret_cast` — самый ленивый из всех кастингов. Он ничего не кастит, он лишь говорит компилятору: считай, что здесь лежит объект типа `<T>`.

`reinterpret_cast` неразрывно связан со strict aliasing.

**strict aliasing** — это правило, которое говорит: компилятор вправе считать, что указатели (или ссылки) разных типов не указывают на одну и ту же память.

Одну и ту же память можно читать и писать через: `char*`, `unsigned char*` и `std::byte*`.

Яркий пример неправильной работы представлен ниже:

**Пример:**

```C++
struct A { int a = 1; };
struct B { int b = 2; };
struct C : A, B { int c = 3; };

C obj;
B* pb = reinterpret_cast<B*>(&obj); // UB: не сдвигает адрес на sizeof(A)!
int val = pb->b; // прочитает A::a (1) вместо B::b (2)
```

Объекты в памяти лежат так:

![[22_107.jpg]]

*Рисунок 1 — Расположение объектов `A`, `B` и `C` в памяти.*

После `reinterpret_cast<B*>(&obj)` адрес остался тем же: `0x1000`, и при выполнении `pb->b` мы получим значение объекта `a`.

**Пример корректного использования `reinterpret_cast`:**

```C++
struct Packet { uint32_t id; uint16_t len; };
Packet pkt{1, 64};

// Разрешено исключением из strict aliasing (char*, unsigned char*, std::byte*)
const auto* raw = reinterpret_cast<const char*>(&pkt);
// send(sock, raw, sizeof(pkt), 0);
```
