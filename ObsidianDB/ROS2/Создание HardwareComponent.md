Перед тем как обсудить настройку и создание HardwareComponent необходимо обсудить следующую делему: ControllerManager и ResourceManager скомпилированные библиотеки. Как зарегестрировать новый HardwareComponent в уже скомпилированном ResourceManager.

Создатели ros_control решили эту проблему через shared библиотеку и .xml файл.
Каждый новый драйвер регистрируется, как shared библиотека и описывается .xml файлом.


Для того, чтобы ros2_control узнал о компаненте необходимо выполнить 3 условия:
* Создать и формить `<hardware>.xml` файл
Пример xml файла можно посмотреть [здесь](https://github.com/X0re4ik/ksivi/blob/719df500214c264d6c1fdefc2f188f628afa3d4e/ksivi_motor_driver/ksivi_motor_driver.xml)
* Описать в CMakeLists.txt создание общей (`shared`/`.so`) библиотеки
Пример настройки CMakeLists.txt можно посмотреть [здесь](https://github.com/X0re4ik/ksivi/blob/719df500214c264d6c1fdefc2f188f628afa3d4e/ksivi_motor_driver/CMakeLists.txt)
* Внутри кода зарагестрировать класс через инструмент `PLUGINLIB_EXPORT_CLASS`
Блок кода можно посмотреть [здесь](https://github.com/X0re4ik/ksivi/blob/719df500214c264d6c1fdefc2f188f628afa3d4e/ksivi_motor_driver/src/mecanum_system_hardware.cpp#L186-L187)

![[22_108.jpg]]

Рисунок N. Подключение HardwareComponent к общему ResourceManager через xml файл и shared-библиотеку.