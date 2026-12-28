
Паттерн в программировании, при котором создаётся много потоков для решения множества мелких задач.

Общий паттер разработки pull-thread:
```cpp
class ThreadPull {
 public:
  explicit ThreadPull(std::size_t count);

  void Enqueue(std::function<void()> task);
};
```

В конструкторе инициализируются потоки и сразуже запускаются.
Команда 