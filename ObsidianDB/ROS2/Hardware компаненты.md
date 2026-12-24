

### Описание файла


#### `<hardware>.xml`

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

```CMakeList.txt
add_library(${PROJECT_NAME} SHARED
  src/mecanum_system_hardware.cpp
)

# 5. Регистрируем XML-манифест в ament_index для pluginlib
# Обязательно ДО вызова ament_package()!
pluginlib_export_plugin_description_file(hardware_interface ksivi_motor_driver.xml)
```

```
PLUGINLIB_EXPORT_CLASS(...)
```

