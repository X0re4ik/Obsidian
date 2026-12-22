

Интерфейсы:

lo - loopback, весь трафик между процессами на машине

eth0, wlan0 - реальные адаптеры

any - реальный интерфейс, который захватывает все интерфесй сразу


```
cat /proc/sys/net/ipv4/ip_local_port_range
32768	60999
```


Внутри Server Hello

Encry