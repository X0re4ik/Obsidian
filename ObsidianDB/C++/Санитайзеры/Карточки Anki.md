# Карточки по санитайзерам

### 1. Что ловит каждый санитайзер?

<details>
<summary>Ответ</summary>

- ASan: выход за границы (heap/stack/global), use-after-free, double free.
- LSan: утечки памяти.
- TSan: data race.
- UBSan: undefined behavior.

</details>

### 2. Какие флаги компиляции включают санитайзеры?

<details>
<summary>Ответ</summary>

- `-fsanitize=address` / `leak` / `thread` / `undefined`.
- Для всех: `-g -O1 -fno-omit-frame-pointer`.

</details>

### 3. Кто что делает в ASan: компилятор и runtime?

<details>
<summary>Ответ</summary>

- Компилятор вставляет проверки перед load/store и redzone для стека и глобальных переменных.
- Runtime подменяет `malloc`/`free` и печатает отчёты.

</details>

### 4. Как кодируется shadow-байт в ASan (масштаб 8:1)?

<details>
<summary>Ответ</summary>

- `0`: все 8 байт доступны.
- `1..7`: доступны только первые k байт.
- Отрицательное: вся группа недоступна, число показывает причину (redzone кучи/стека/глобальных, freed).

</details>

### 5. `malloc(11)`: какие shadow-байты и что будет на `p[11]`?

<details>
<summary>Ответ</summary>

- Группа 1: `0`. Группа 2: `3` (байты 8, 9, 10).
- `p[11]` имеет смещение 3 >= k=3, значит, ошибка `heap-buffer-overflow`.

</details>

### 6. Как LSan ищет утечки?

<details>
<summary>Ответ</summary>

1. Остановить потоки (ptrace).
2. Собрать корни: стеки, `.data`/`.bss`, TLS, регистры.
3. Просканировать корни пословно по таблице выделений (подходит адрес в любом месте блока).
4. Flood fill по достижимым блокам.
5. Непомеченные блоки: утечки.

</details>

### 7. Чем отличаются direct и indirect leak?

<details>
<summary>Ответ</summary>

- Direct: на блок никто не указывает.
- Indirect: на блок указывают только другие утёкшие блоки.
- Утечка = недостижим, а не просто не освобождён. Глобальный указатель на блок не даёт утечки.

</details>

### 8. Как проверить утечки в долгоживущем сервисе?

<details>
<summary>Ответ</summary>

- `leak_check_at_exit=0`.
- Ручной вызов `__lsan_do_leak_check()` или `__lsan_do_recoverable_leak_check()`, если процесс должен жить дальше.

</details>

### 9. Как ASan ловит use-after-return?

<details>
<summary>Ответ</summary>

- Флаг: `detect_stack_use_after_return=1`.
- Механизм: fake stack, кадры функции помечаются недоступными после возврата.
- Выключен из-за расхода памяти и времени. В новых Clang на Linux мог стать включённым по умолчанию.

</details>

### 10. Что хранит shadow-ячейка TSan?

<details>
<summary>Ответ</summary>

- TID потока, epoch (часы потока в момент доступа), смещение внутри слова, флаг записи.
- В каждом 8-байтном слове N ячеек.

</details>

### 11. Каково условие happens-before в TSan?

<details>
<summary>Ответ</summary>

- `s.epoch <= T.clk[s.tid]`.
- Если неверно, а один из двух доступов запись, то это data race.

</details>

### 12. Что делают acquire и release мьютекса в vector clock?

<details>
<summary>Ответ</summary>

- Acquire (lock): `T.clk = max(T.clk, m.clock)`.
- Release (unlock): `m.clock = T.clk`.

</details>

### 13. Какие санитайзеры нельзя комбинировать?

<details>
<summary>Ответ</summary>

- TSan с ASan и LSan (оба претендуют на shadow memory).
- UBSan сочетается со всеми.
- Минимум две сборки в CI: `address,undefined` и `thread`.

</details>

### 14. Каков примерный overhead санитайзеров?

<details>
<summary>Ответ</summary>

- ASan: ~2× CPU, ~2–3× память.
- LSan отдельно: почти 0 (разовая проверка при выходе).
- TSan: 5–15× CPU, 5–10× память.
- UBSan: небольшой.

</details>

### 15. Как передать настройки санитайзеру?

<details>
<summary>Ответ</summary>

- Строка в `ASAN_OPTIONS` / `LSAN_OPTIONS` / `TSAN_OPTIONS`, разделитель `:`.
- Файл: `include=<path>`.
- Подавления: `suppressions=<path>`.
- Логи: `log_path` (пишет в `log_path.pid`).

</details>

