# Создание и регистрация `HardwareComponent`

Перед тем как обсуждать настройку и написание `HardwareComponent`, нужно ответить на важный вопрос: **`ControllerManager` и `ResourceManager` — уже скомпилированные библиотеки.** Как зарегистрировать в них новый `HardwareComponent`, не пересобирая сам `ros2_control`?

Создатели `ros2_control` решили эту задачу через механизм **`pluginlib`**: каждый новый драйвер собирается как **shared-библиотека (`.so`)** и описывается **XML-манифестом**, после чего `ResourceManager` динамически подгружает его во время запуска (`dlopen()`).

Чтобы `ros2_control` узнал о новом компоненте, нужно выполнить **3 условия**:

1. **Создать и оформить `<hardware>.xml` файл** — описать в нём путь к `.so`, публичное имя плагина, C++-класс и базовый интерфейс (`SystemInterface`, `ActuatorInterface` или `SensorInterface`).
   Пример XML-файла можно посмотреть [здесь](https://github.com/X0re4ik/ksivi/blob/719df500214c264d6c1fdefc2f188f628afa3d4e/ksivi_motor_driver/ksivi_motor_driver.xml).

2. **Настроить `CMakeLists.txt`** — собрать **shared-библиотеку (`.so`)**, установить её в `install/lib/` и зарегистрировать XML-манифест с помощью `pluginlib_export_plugin_description_file(hardware_interface <xml>)`.
   Пример `CMakeLists.txt` можно посмотреть [здесь](https://github.com/X0re4ik/ksivi/blob/719df500214c264d6c1fdefc2f188f628afa3d4e/ksivi_motor_driver/CMakeLists.txt).

3. **Зарегистрировать C++-класс через макрос `PLUGINLIB_EXPORT_CLASS`** — в `.cpp`-файле, чтобы при вызове `dlopen()` статический конструктор автоматически добавил фабрику класса во внутренний реестр `class_loader`.
   Блок кода можно посмотреть [здесь](https://github.com/X0re4ik/ksivi/blob/719df500214c264d6c1fdefc2f188f628afa3d4e/ksivi_motor_driver/src/mecanum_system_hardware.cpp#L186-L187).

![[22_108.jpg]]

*Рисунок N. Подключение `HardwareComponent` к общему `ResourceManager` через XML-файл и shared-библиотеку.*