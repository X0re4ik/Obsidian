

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
* type="ksivi_motor_driver::MecanumSystemHardware" - реальное C++ имя, по нему загрузчик ищет фа