
Паттерн в программировании, при котором создаётся много потоков для решения множества мелких задач.

Общий паттер разработки pull-thread:
```cpp
class ThreadPull {
 public:
  explicit ThreadPull(std::size_t count);

  void Enqueue(std::function<void()> task);
};
```

Конструктор - создает сам пулл-потоков
Enqueue добавляет новую задачу в очередь

Общая идея:
* Конструктор запускает стартует потоки и складывает их в массив, инициализирует очередь задач
* Внутри каждого потока мы запскаем бесконечный цикл
* Внтури цикла, мы по условию (condition_variable) ждеем сигнала, что очередь задачь не пуста
* Забираем задачу из очередт
* Выполняем


Эталонная реализация
```c[[]]
class ThreadPull {
 public:
  explicit ThreadPull(std::size_t count) {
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

  ThreadPull(const ThreadPull&) = delete;
  ThreadPull(ThreadPull&&) = delete;

  ThreadPull& operator=(ThreadPull&& other) = delete;
  ThreadPull& operator=(const ThreadPull& other) = delete;

  ~ThreadPull() {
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