

ros2 node list

colcon build


source ./install/setup.bash


1 папка это проектс  подмодлями

colcon build --packages-select robolaunch_cloudy_navigation


colcon build --packages-select robolaunch_cloudy_navigation


colcon list 


https://docs.ros.org/en/foxy/Tutorials/Beginner-Client-Libraries/Creating-Your-First-ROS2-Package.html

ros2 pkg create --build-type ament_cmake ament_python my_first_pkg 


## Операции с топиками.

```bash
ros2 topic info /scan
```
Информация по топику: тип, колиечство подписчиков, количество публикаторов

```bash
ros2 topic echo /scan
```

Посмотреть содержимое топика. Полезные флаги `--once` (одно сообщение) и `--field` (опредленное поле)


```bash
ros2 topic hz /scan
```

Узнать частоту публикации данных в топик


Посмотреть структуру сообщения:
```bash
ros2 interface show sensor_msgs/msg/LaserScan
```



```bash
rviz2 --ros-args -p use_sim_time:=true
```



ros2 launch --launch-prefix echo ksivi_bringup rviz.launch.py