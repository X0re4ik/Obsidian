
Материал
https://habr.com/ru/companies/otus/articles/831966/


/etc/security/limits.conf


**Core dump** - это файл со снимком памяти процесса в момент его аварийного завершения, содержащий состояние регистров, стек вызовов всех потоков и значения переменных.


1) Создать директорию /var/core-dump/
```
mkdir -p /var/core-dump/
chmod 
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