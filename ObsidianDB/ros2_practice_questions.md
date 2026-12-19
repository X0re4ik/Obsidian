# Практика ROS 2 (C++ / Systems): список вопросов

## Архитектура ROS 2, DDS и коммуникация
- Чем архитектура ROS 2 принципиально отличается от ROS 1 (отказ от `roscore`, слой RMW, DDS, поддержка real-time)?
- Когда использовать Topic, когда Service, а когда Action? Приведи практические примеры для каждого механизма.
- Что такое DDS (Data Distribution Service) и RMW (ROS Middleware Interface)? Как смена DDS-реализации (Fast DDS, Cyclone DDS, Zenoh) влияет на работу системы?
- Как работают политики QoS (Quality of Service): `Reliability` (Reliable vs Best Effort), `Durability` (Transient Local vs Volatile), `History`, `Depth`, `Deadline`? Что произойдёт при несовместимости QoS у publisher и subscriber?
- Что такое Lifecycle Nodes (управляемые узлы) и какие состояния они проходят (`Unconfigured`, `Inactive`, `Active`, `Finalized`)? Зачем они нужны на реальном роботе?
- Что такое Composable Nodes и intra-process communication? Как они позволяют передавать тяжёлые сообщения (например, облака точек или изображения) с zero-copy?

## C++ (rclcpp), Executors и сборка
- Как устроен `rclcpp::Node` и в чём разница между `SingleThreadedExecutor`, `MultiThreadedExecutor` и `StaticSingleThreadedExecutor`?
- Зачем нужны `CallbackGroup` (`MutuallyExclusive` и `Reentrant`) и как избежать deadlock при вызове Service изнутри callback-а в C++?
- Как правильно работать с параметрами узла (`declare_parameter`, `get_parameter`, `add_on_set_parameters_callback`) для динамической реконфигурации?
- Как устроена структура пакета ROS 2 на C++: за что отвечают `package.xml`, `CMakeLists.txt` (`ament_cmake`) и как работает сборка через `colcon build` (включая `--symlink-install`)?
- Как создать и подключить свои пользовательские интерфейсы (`.msg`, `.srv`, `.action`) в отдельном пакете и использовать их в C++?
- Как устроены `launch`-файлы в ROS 2 (Python / XML / YAML): как передавать параметры, ремапить топики, задавать namespace и управлять порядком запуска узлов?

## Кинематика, TF2 и описание робота
- Как устроена система координат в ROS (REP-103, REP-105) и какая связь между фреймами `map`, `odom`, `base_footprint` и `base_link`?
- Как работает `TF2` под капотом: чем отличаются статические (`/tf_static`) и динамические (`/tf`) трансформации?
- Как в C++ правильно запрашивать трансформацию через `tf2_ros::Buffer` и `TransformListener`? Почему возникают ошибки экстраполяции во времени и как с ними работать?
- В чём разница между `URDF`, `Xacro` и `SDF`? Как описать звенья (`link`), шарниры (`joint`), инерцию, коллизии и визуализацию робота?
- Зачем нужен узел `robot_state_publisher` и как он связан с топиком `/joint_states` и деревом TF2?

## Навигация, управление и симуляция
- Как устроен фреймворк `ros2_control`: какая роль у `Controller Manager`, `Hardware Interface` (System / Actuator / Sensor) и контроллеров (например, `diff_drive_controller`)?
- Из каких основных компонентов состоит стек `Nav2` (планировщик, контроллер, recovery behaviors, behavior trees, costmaps, локализация)?
- Чем отличается локальная costmap от глобальной и как сенсоры (LiDAR, камера глубины) обновляют препятствия?
- В чём разница между SLAM (например, `slam_toolbox`) и локализацией по готовой карте (`AMCL`)?
- Как подключить симулятор (Gazebo Sim) к ROS 2 через `ros_gz_bridge` и как правильно работать с симулированным временем (`use_sim_time`)?

## Отладка, rosbag2 и продакшен-практики
- Какие базовые CLI-команды `ros2` ты используешь для диагностики (`node`, `topic hz/bw/echo`, `interface`, `doctor`, `param`, `wtf`)?
- Как работать с `rosbag2` (запись, воспроизведение, фильтрация топиков, формат MCAP) для отладки алгоритмов без физического робота?
- Как диагностировать проблемы с деревом трансформаций (`view_frames`, `tf2_echo`) и визуализировать данные в `RViz2`, `rqt_graph` или `Foxglove`?
- Какие проблемы возникают с DDS discovery в локальной сети, Wi-Fi и Docker-контейнерах (`ROS_DOMAIN_ID`, `ROS_LOCALHOST_ONLY`, multicast, discovery server)?
- Какие практики помогают уменьшить задержки (latency) и джиттер в C++ узлах ROS 2 (избегание аллокаций в callback, lock-free очереди, изоляция ядер CPU, `SCHED_FIFO`)?
