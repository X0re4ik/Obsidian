
1) Создание своего собственного центра сертфиикации
```bash
openssl req -new -x509 -days 3650 -nodes \
  -subj "/CN=MQTT-Root-CA" \
  -keyout ca.key -out ca.crt
```

