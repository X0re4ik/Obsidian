
Что значит shadow-байт `3` в ASan?

Какие пары санитайзеров несовместимы и почему?

Как работает acquire/release мьютекса в терминах vector clock?

Как LSan отличает direct leak от indirect?

Почему `-fsanitize=address` не ловит stack-use-after-return без флага (проверь для своей версии Clang)?

### 1. Что ловит каждый санитайзер?

<details>
<summary>Ответ</summary>

- ASan: выход за границы (heap/stack/global), use-after-free, double free.
- LSan: утечки памяти.
- TSan: data race.
- UBSan: undefined behavior.

</details>

