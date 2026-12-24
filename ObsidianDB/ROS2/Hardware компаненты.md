

### Описание файла


#### `<hardware>.xml`

1) 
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

Данный файл лежит в корне проекта и представляет из себя xml описание нашего драйвера. На что важно обатить внимание:
* type="ksivi_motor_driver::MecanumSystemHardware" - реальное C++ имя, по нему загрузчик ищет фабрику внтури .so файла
* name="ksivi_motor_driver/MecanumSystemHardware" - публичны строковый ключ в реестре `pluginlib`
* base_class_type="hardware_interface::SystemInterface" - то, от кого мы унаследовались при создании нашего узла
* path="ksivi_motor_driver" - это название нашего .so файла

2) 
```CMakeList.txt
add_library(${PROJECT_NAME} SHARED
  src/mecanum_system_hardware.cpp
)

# 5. Регистрируем XML-манифест в ament_index для pluginlib
# Обязательно ДО вызова ament_package()!
pluginlib_export_plugin_description_file(hardware_interface ksivi_motor_driver.xml)
```

3) 
```
PLUGINLIB_EXPORT_CLASS(...)
```

кладёт внутрь самой `.so`-библиотеки фабричную функцию `new MecanumSystemHardware()`. Если забыть этот макрос, загрузчик найдёт и XML, и `.so`, но при попытке создать объект упадёт с ошибкой, что класс не зарегистрирован в библиотеке.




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

В блоке controller_manager описываются контроллеры, которые 