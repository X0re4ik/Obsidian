## `HardwareComponent`

**`HardwareComponent`** — в коде наследник `hardware_interface::SystemInterface`, `ActuatorInterface` или `SensorInterface` , которые в свою очередь наследуются от `rclcpp_lifecycle::node_interfaces::LifecycleNodeInterface`.

Это связующее звено между железом и программным кодом. Именно здесь происходит открытие соединения с моторами, датчиками, сенсорами и т. д. Данный компонент представляет собой конечный автомат с методами, характерными для `LifecycleNode`: `on_configure`, `on_activate`, `on_deactivate` и соответствующими переходами.

Таблица переходов между состояниями и список состояний представлены ниже:

![[hero 1.jpeg]]

*Рисунок 1. Таблица переходов в `LifecycleNode`*

---

## `ResourceManager`

`ResourceManager` в стандартных реализациях приложения не изменяется. Его логика стабильна и не должна меняться. Он подгружает `.so`-библиотеки (через `pluginlib`), читает соответствующие XML-файлы и владеет обёртками-указателями (`CommandInterface` / `StateInterface`), через которые контроллеры получают доступ к памяти `HardwareComponent`.

---

## `Controller`

Логика обновления данных. Контроллер представляет собой «мозг» системы, своеобразный мини-компьютер. Он принимает данные из топика, сохраняет их у себя и записывает вычисленные команды в общую с `HardwareComponent` память. Таким образом, `Controller` и `HardwareComponent` общаются напрямую через общую память, а не через DDS.

Контроллер работает в двух сегментах — **real-time (RT)** и **non-real-time (non-RT)**:
- **Real-time сегмент** — сегмент, в котором запрещены новые динамические аллокации памяти (например, `push_back()` с расширением `std::vector`, `new`, `malloc`, создание `std::string`), а также блокирующие мьютексы и I/O. Сами `std::vector` / `std::string` использовать можно, если память под них выделена заранее (в `on_init()` / `on_configure()`).
- **Non-real-time сегмент** — сегмент, где разрешены любые аллокации и блокировки, а системе позволено «лагать». Именно в этом сегменте происходит подписка на топики и работа с параметрами.

Важное свойство `Controller`: он **не является узлом** в типичном понимании ROS 2, но внутри него есть объект `LifecycleNode`, получить который можно с помощью `get_node()`.

RT и non-RT могут общаться между собой, но только через **lock-free** структуры. В ROS 2 для этого реализованы `realtime_tools::RealtimeBuffer` и `realtime_tools::RealtimePublisher`.

> **Примечание:** real-time в контроллере — только метод `update()`, остальные методы (`on_init`, `on_configure`, колбэки подписок и т. д.) выполняются в non-RT.

---

## `ControllerManager`

Внутри одного `ros2_control_node` может быть множество контроллеров, приводов и датчиков: контроллеры **читают датчики** (`StateInterface`) и **управляют приводами** (`CommandInterface`), а самими контроллерами управляет `ControllerManager`.

Именно этот компонент запускает цикл `read → update → write`:

```cpp
void read(const rclcpp::Time & time, const rclcpp::Duration & period)
{
  resource_manager_->read(time, period);   // вызывает read() у всех HardwareComponent
}

void update(const rclcpp::Time & time, const rclcpp::Duration & period)
{
  for (auto & controller : active_controllers_) {
    controller->update(time, period);      // вызывает update() у всех активных контроллеров
  }
}

void write(const rclcpp::Time & time, const rclcpp::Duration & period)
{
  resource_manager_->write(time, period);  // вызывает write() у всех HardwareComponent
}
```

`ControllerManager` также работает в двух потоках: **RT** и **non-RT**. Именно он (через `ros2_control_node`) запускает методы контроллеров в RT и non-RT. Упрощённая реализация этой логики:

```cpp
int main(int argc, char ** argv)
{
  rclcpp::init(argc, argv);

  // 1. Общий non-RT executor (для сервисов ControllerManager и колбэков всех контроллеров)
  auto executor = std::make_shared<rclcpp::executors::MultiThreadedExecutor>();

  // 2. Создаём единственный ControllerManager (он сам создаст ResourceManager,
  //    распарсит URDF из параметра robot_description и загрузит .so железа)
  auto cm = std::make_shared<controller_manager::ControllerManager>(
    executor, "controller_manager");

  // 3. Добавляем сам ControllerManager в executor
  executor->add_node(cm);

  // 4. Запускаем non-RT поток — он крутит сервисы и подписки (/cmd_vel и т. д.)
  std::thread cm_thread([executor]() {
    executor->spin();
  });

  // 5. Узнаём частоту RT-цикла из controllers.yaml (например, 50 Гц -> период 20 мс)
  const int update_rate = cm->get_update_rate();
  const auto period = rclcpp::Duration::from_nanoseconds(1e9 / update_rate);
  auto next_iteration = std::chrono::steady_clock::now();

  // 6. Главный RT-цикл (работает в основном потоке!)
  while (rclcpp::ok())
  {
    auto now = cm->now();

    cm->read(now, period);    // читает состояние со всех HardwareComponent
    cm->update(now, period);  // вызывает update() у всех активных контроллеров
    cm->write(now, period);   // отправляет команды во все HardwareComponent

    // Ждём до следующего тика (например, ровно 20 мс от начала итерации)
    next_iteration += std::chrono::nanoseconds(static_cast<int64_t>(1e9 / update_rate));
    std::this_thread::sleep_until(next_iteration);
  }

  // 7. Аккуратное завершение
  executor->cancel();
  cm_thread.join();
  rclcpp::shutdown();
  return 0;
}
```

***

## Верхнеуровневая структура `ros2_control`

- Всё запускается в одном процессе (`ros2_control_node`) с **двумя потоками**: **RT** и **non-RT**.
- В **RT-потоке** выполняются `read() → update() → write()`, поэтому **RT-методы** `HardwareComponent` (`read`, `write`) и `Controller` (`update`) должны быть **lock-free / non-blocking** (без ожидания мьютексов и новых аллокаций).
- В **non-RT-потоке** происходит общение с внешним миром: подписки на топики, публикация данных и вызовы сервисов.
- Над `Controller` и `HardwareComponent` находится **`ResourceManager`** — общий компонент, который контролирует и разделяет ресурсы (интерфейсы) между контроллерами и железом.
- Над `ResourceManager` находится **`ControllerManager`**, задача которого — обеспечивать работу всех компонентов в едином цикле.

![[22_109 1.jpg]]

*Рисунок 2. Диаграмма взаимодействия компанентов в структуре ros_control*
