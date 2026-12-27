
URDF (Unified Robot Description Format) - это xml формат для описания модели робота. Его используют ROS/rviz/Gazebo

Модель робота по URDF представляет из себя дерево жестких тел (links), соединенных суставами (joints)

Общая схема архитектуры URDF файла:

```text
<robot name="...">
 ├── <material>            (опционально, глобальные цвета)
 ├── <link> × N            (узлы дерева: жёсткие тела)
 │     ├── <inertial>      масса, центр масс, инерция
 │     ├── <visual>        как выглядит
 │     └── <collision>     как сталкивается
 ├── <joint> × N           (рёбра дерева: связь двух link)
 │     ├── <parent link>
 │     ├── <child link>
 │     ├── <origin>        смещение child относительно parent
 │     ├── <axis>          ось движения
 │     ├── <limit>         пределы, усилие, скорость
 │     └── <dynamics>      демпфирование, трение
 ├── <transmission>        привод ↔ сустав
 └── <gazebo>              расширения для симулятора
```

## link

link - жестко тело, звено манипулятора, колесо схват. 
Свойства:
* visual (форма и внешний вид)
* collision (геометрия для детекции столкновения)
* inertial (масса и инерция)


## joint

joint - соединение между двумя звеньями. Оно задаёт, где расположено следующее звено, вокруг какой оси оно вращается, в каких пределах и с каким усилием двигатель может его двигать


МИнимальный пример

```xml
<robot name="demo">
  <link name="base_link">
    <visual><geometry><box size="0.4 0.2 0.1"/></geometry></visual>
    <collision><geometry><box size="0.4 0.2 0.1"/></geometry></collision>
    <inertial><mass value="2.0"/><inertia ixx="0.01" iyy="0.01" izz="0.01" ixy="0" ixz="0" iyz="0"/></inertial>
  </link>
  <link name="wheel"/>
  <joint name="wheel_joint" type="continuous">
    <parent link="base_link"/><child link="wheel"/>
    <origin xyz="0.2 0.1 0" rpy="-1.57 0 0"/>
    <axis xyz="0 0 1"/>
  </joint>
</robot>
```