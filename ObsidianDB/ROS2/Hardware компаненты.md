
# Архитектура `ros2_control`

## `HardwareComponent`

**`HardwareComponent`** — в коде наследник `hardware_interface::SystemInterface`, `ActuatorInterface` или `SensorInterface` , которые в свою очередь наследуются от `rclcpp_lifecycle::node_interfaces::LifecycleNodeInterface`.

Это связующее звено между железом и программным кодом. Именно здесь происходит открытие соединения с моторами, датчиками, сенсорами и т. д. Данный компонент представляет собой конечный автомат с методами, характерными для `LifecycleNode`: `on_configure`, `on_activate`, `on_deactivate` и соответствующими переходами.

Таблица переходов между состояниями и список состояний представлены ниже:

![[hero 1.jpeg]]

Рисунок N. Таблица переходов в `LifecycleNode`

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

Рисунок N. Диаграмма взаимодействия компанентов в структуре ros_control

Далее перейдём к деталям настройки и описанию всех необходимых файлов для каждого из компонентов.






# Практическая реализация узлов


На практике реализуются и пишутся чаще всего два модйлю: 
- `HardwareComponent`  - описание того, как работать с жеолезом (дайвер)
- `Controller` - какие топики слушать и как кобрабатывать данные

ControllerManager же конфигурируется через urdf файл, о котором мы поговорим далее.


## HardwareComponent

Перед тем как обсудить настройку и создание HardwareComponent необходимо обсудить следующую делему: ControllerManager и ResourceManager скомпилированные библиотеки. Как зарегестрировать новый HardwareComponent в уже скомпилированном ResourceManager.

Создатели ros_control решили эту проблему через shared библиотеку и .xml файл.
Каждый новый 


Для того, чтобы ros2_control узнал о компаненте необходимо выполнить 3 условия:
* Создать и формить `<hardware>.xml` файл
* Описать в CMakeLists.txt создание общей (`shared`/`.so`) библиотеки
* Внутри кода зарагестрировать класс через инструмент `PLUGINLIB_EXPORT_CLASS`

Разберем чуть поподробнее каждый из инструментов:

### Создать и формить `<hardware>.xml` файл

Файл оформляется в корне проекта. Посмотрим на его соедержимое:

```xml
<?xml version="1.0"?>
<library path="ksivi_motor_driver">
  <class name="ksivi_motor_driver/MecanumSystemHardware"
         type="ksivi_motor_driver::MecanumSystemHardware"
         base_class_type="hardware_interface::SystemInterface">
    <description>
      Четырёхколёсный mecanum SystemInterface для KSIVI.
    </description>
  </class>
</library>
```

На что важно обатить внимание:
* `type="ksivi_motor_driver::MecanumSystemHardware"` - реальное C++ имя, по нему загрузчик ищет фабрику внтури `.so` файла
* `name="ksivi_motor_driver/MecanumSystemHardware"` - публичны строковый ключ в реестре `pluginlib`
* `base_class_type="hardware_interface::SystemInterface"` - то, от кого мы унаследовались при создании нашего узла
* `path="ksivi_motor_driver"` - это название нашего `.so` файла

#### Описать в CMakeLists.txt создание общей (`shared`/`.so`) библиотеки

TODO
```CMakeList.txt
add_library(${PROJECT_NAME} SHARED
  src/mecanum_system_hardware.cpp
)

# 5. Регистрируем XML-манифест в ament_index для pluginlib
# Обязательно ДО вызова ament_package()!
pluginlib_export_plugin_description_file(hardware_interface ksivi_motor_driver.xml)
```

####  Внутри кода зарагестрировать класс через инструмент `PLUGINLIB_EXPORT_CLASS`

Ранее мы упоминули, что каждый компанент железки представляет является `shared` библиотекой, которую подгружает в себя `hardware_interface::ResourceManager`. Связка `<библиотека>.so + <библиотека>.xml` описание позоляет hardware_interface::ResourceManager понять, что перед ним за узел. 

Выглядит объявление так:
```C++
PLUGINLIB_EXPORT_CLASS(
	ksivi_motor_driver::MecanumSystemHardware,
	hardware_interface::SystemInterface
);
```

Разбор работы этого загрузчика выходит за рамки данного разбора. Данная конструкция необходима для того, чтобы загрузчик `dlopen` внутри `ResourceManager` смог загрузить нашу библиотеку.


![[22_1.jpg]]
Рисунок N. Карта загрузки драйверов объектом `ResourceManager`














Тег `<ros2_control>` внутри URDF это контракт между описанием робота и C++ плагином. Именно гон попадает в `on_init(const HardwareInfo& info)` нашего железяки, а парсит его ResorceMnagaer

Пример:
```xml
<ros2_control name="KsiviMecanumBase" type="system">
  <hardware>
    <plugin>ksivi_motor_driver/MecanumSystemHardware</plugin>
    <param name="can_interface">can0</param>
    <param name="wheel_fl_id">0x201</param>
    <param name="wheel_fr_id">0x202</param>
    <param name="wheel_rl_id">0x203</param>
    <param name="wheel_rr_id">0x204</param>
  </hardware>

  <joint name="front_left_wheel_joint">
    <command_interface name="velocity"/>
    <state_interface name="position"/>
    <state_interface name="velocity"/>
  </joint>

  <joint name="front_right_wheel_joint">
    <command_interface name="velocity"/>
    <state_interface name="position"/>
    <state_interface name="velocity"/>
  </joint>

  <joint name="rear_left_wheel_joint">
    <command_interface name="velocity"/>
    <state_interface name="position"/>
    <state_interface name="velocity"/>
  </joint>

  <joint name="rear_right_wheel_joint">
    <command_interface name="velocity"/>
    <state_interface name="position"/>
    <state_interface name="velocity"/>
  </joint>
</ros2_control>
```

Блок hardware описывает ключевые компаненты железа, напрмиер для can порта это могут быт can id, интефейс и т.д. Здесь же описан параметр plugin, который сообщает, что именно этот плаги рабоаетс с таким то набором содержимого.
Блоки joint описывают основные элменты, котороым обращается железо. Здесь опредляется интерфесы, куда ситсема пишет данные и откуда читает 



Последний элемент в цепочке: controllers.yaml

В блоке controller_manager описываются контроллеры, которые обсудиживатся менеджером, общая частота обноаления, а также параметры конкретного контроллера.

Пример
```
controller_manager:
  ros__parameters:
    update_rate: 50  # Гц: сколько раз в секунду вызываются read(), update(), write()

    # Объявляем контроллеры (имя: тип плагина)
    joint_state_broadcaster:
      type: joint_state_broadcaster/JointStateBroadcaster

    mecanum_drive_controller:
      type: mecanum_drive_controller/MecanumDriveController

# Параметры конкретного контроллера (ключ совпадает с именем выше)
mecanum_drive_controller:
  ros__parameters:
    # Имена ОБЯЗАНЫ 1-в-1 совпадать с <joint> в URDF
    front_left_wheel_command_joint_name: "front_left_wheel_joint"
    front_right_wheel_command_joint_name: "front_right_wheel_joint"
    rear_left_wheel_command_joint_name: "back_left_wheel_joint"
    rear_right_wheel_command_joint_name: "back_right_wheel_joint"

    kinematics:
      wheels_radius: 0.05                  # радиус колеса, м
      sum_of_robot_center_projection_on_X_Y_axis: 0.35  # lx + ly, м

    reference_timeout: 0.5   # через сколько сек без /cmd_vel обнулить скорости
    base_frame_id: "base_link"
    odom_frame_id: "odom"
    enable_odom_tf: true
```

