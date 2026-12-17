
Материал
https://habr.com/ru/companies/otus/articles/831966/


/etc/security/limits.conf


**Core dump** - это файл со снимком памяти процесса в момент его аварийного завершения, содержащий состояние регистров, стек вызовов всех потоков и значения переменных.


1) Создать директорию /var/core-dump/
```bash
sudo mkdir -p /var/core-dump/
sudo chmod 1777 /var/core-dump/
```

2) Переопредлеить `core_pattern`:
```bash
sudo sysctl -w kernel.core_pattern=/var/core-dump/core.%e.%p.%t
```

3) Сохранить настройку после перезагрузки сервера:
```bash
sudo vi /etc/sysctl.d/99-core-pattern.conf
```

4) Обновить конфигурацию
```bash
sudo sysctl --system

* Applying /etc/sysctl.d/99-core-pattern.conf ...
kernel.core_pattern = /var/core-dump/core.%e.%p.%t
```





## Настройка core dump

### systemd-приложение

Если приложение является systemd, то настройка генерации core dump описывается внтури systemd файла:

```text
[Service]
ExecStart=/tmp/my-app/bin/my_cpp_server
LimitCORE=infinity
ExecStopPost=/usr/local/bin/on_app_stop.py
```

По умолчанию все coredump-ы systemd приложений пишутся по пути 


Вызвать падение сервиса:

```bash
sudo systemctl kill --signal=SIGABRT myserver.service
```