
Выделют 5 базовых типов алокаторов:
* Arena (Linear / Bump) - 
* Pool (Block)
* Free List
* Buddy
* Slab

### Какие преимущества есть у стандартного `std::allocator` в `std::vector`?

`std::allocator` внутри `std::vector` имеет ряд преимуществ:
- Выделение памяти непрерывным куском
- 