---
sr_due: 2026-12-29
sr_last: 2026-12-28
sr_interval: 1
sr_stage: 1
sr_reps: 1
sr_lapses: 0
sr_status: review
---

## Идея

Thread Pool — паттерн, при котором заранее создаётся фиксированное число рабочих потоков, а множество мелких задач раздаётся им через общую очередь. Потоки не создаются и не уничтожаются на каждую задачу, поэтому накладные расходы меньше, а число одновременно работающих потоков ограничено.

## Интерфейс

```cpp
class ThreadPool {
 public:
  explicit ThreadPool(std::size_t count);

  void Enqueue(std::function<void()> task);
};
```

- Конструктор создаёт `count` рабочих потоков и запускает их.
- `Enqueue` добавляет задачу в очередь и будит один из потоков.
- Деструктор дожидается выполнения всех задач из очереди и завершает потоки.

## Общая идея реализации

1. Конструктор запускает потоки и складывает их в массив (`std::vector<std::thread>`), заводит очередь задач (`std::queue<std::function<void()>>`).
2. Каждый поток выполняет бесконечный цикл.
3. Внутри цикла поток под мьютексом ждёт на `std::condition_variable`, пока очередь не станет непустой или не придёт сигнал остановки.
4. Если пришёл сигнал остановки и очередь пуста, поток завершается.
5. Иначе поток забирает задачу из очереди и освобождает мьютекс.
6. Задача выполняется **вне** блокировки.
7. Деструктор под мьютексом выставляет флаг остановки, вызывает `notify_all` и делает `join` для всех потоков.

## Эталонная реализация

```cpp
#include <condition_variable>
#include <cstddef>
#include <functional>
#include <mutex>
#include <queue>
#include <thread>
#include <vector>

class ThreadPool {
 public:
  explicit ThreadPool(std::size_t count) {
    threads_.reserve(count);

    for (std::size_t i = 0; i < count; ++i) {
      threads_.emplace_back([this]() {
        while (true) {
          std::function<void()> task;
          {
            std::unique_lock lock(m_);
            cv_.wait(lock,
                     [this]() { return stop_signal_ || !tasks_.empty(); });

            if (tasks_.empty()) {
              return;
            }

            task = std::move(tasks_.front());
            tasks_.pop();
          }
          task();
        }
      });
    }
  }

  void Enqueue(std::function<void()> task) {
    {
      std::lock_guard lock(m_);
      tasks_.push(std::move(task));
    }
    cv_.notify_one();
  }

  ThreadPool(const ThreadPool&) = delete;
  ThreadPool(ThreadPool&&) = delete;

  ThreadPool& operator=(ThreadPool&&) = delete;
  ThreadPool& operator=(const ThreadPool&) = delete;

  ~ThreadPool() {
    {
      std::lock_guard lock(m_);
      stop_signal_ = true;
    }
    cv_.notify_all();

    for (auto& thread : threads_) {
      thread.join();
    }
  }

 private:
  std::queue<std::function<void()>> tasks_;
  std::mutex m_;
  std::vector<std::thread> threads_;
  std::condition_variable cv_;
  bool stop_signal_ = false;
};
```

## Что важно помнить (типичные ошибки)

- **Затенение переменной.** Внутри блока нужно писать `task = std::move(tasks_.front());`, а не `auto task = ...`. Иначе создаётся новая локальная переменная, а внешняя остаётся пустой, и вызов `task()` бросает `std::bad_function_call`. Компиляция с `-Wshadow` ловит эту ошибку.
- **Флаг остановки под мьютексом.** `stop_signal_` нужно менять под тем же мьютексом, на котором ждут потоки. Иначе возможна гонка данных и потерянное пробуждение: поток проверил предикат, не успел заснуть, а `notify_all` уже прошёл, и `join` зависает навсегда.
- **Предикат в `wait`.** Условие `stop_signal_ || !tasks_.empty()` защищает от ложных пробуждений.
- **Выход только при пустой очереди.** Условие `tasks_.empty()` после `wait` гарантирует, что при остановке потоки сначала доработают оставшиеся задачи.
- **Задача вне блокировки.** `task()` вызывается после выхода из блока с `unique_lock`, иначе потоки выполняли бы задачи по одному.
- **`notify_one` после отпускания мьютекса** в `Enqueue` и `notify_all` в деструкторе.
- **Запрет копирования и перемещения.** Лямбды потоков захватывают `this`, поэтому объект нельзя копировать или перемещать.
- **Исключения из задач.** Если задача бросит исключение, оно выйдет из потока и вызовет `std::terminate`. Если пул должен пережить такое исключение, оберните вызов в `try { task(); } catch (...) {}`.

## Как проверять

Сборка с предупреждениями и санитайзерами (по отдельности):

```bash
g++ -std=c++17 -Wall -Wextra -Wshadow -g -O1 -fsanitize=thread main.cpp -o t -pthread
g++ -std=c++17 -Wall -Wextra -Wshadow -g -O1 -fsanitize=address,undefined main.cpp -o t -pthread
```

Запускайте тесты несколько раз подряд, чтобы поймать редкие гонки.