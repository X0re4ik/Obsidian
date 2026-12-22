

Интерфейсы:

lo - loopback, весь трафик между процессами на машине

eth0, wlan0 - реальные адаптеры

any - реальный интерфейс, который захватывает все интерфесй сразу


```
cat /proc/sys/net/ipv4/ip_local_port_range
32768	60999
```


**ServerHello** — единственное из пяти, которое видно в Wireshark без ключей.
- Содержит выбранный cipher suite, server random и расширение supported_versions. Оно обязательно в каждом TLS 1.3 ServerHello.[rfc-editor](https://www.rfc-editor.org/info/rfc8446/)
- Здесь же key_share с публичным ECDHE-значением сервера. Получив его, обе стороны считают общий секрет и выводят из него ключи рукопожатия.
- В ServerHello допускаются только расширения, нужные для создания криптографического контекста и согласования версии.[rfc-editor](https://www.rfc-editor.org/info/rfc8446/)

**EncryptedExtensions**
- Сервер всегда отправляет это сообщение сразу после ServerHello. Это первое сообщение, зашифрованное ключами рукопожатия (server_handshake_traffic_secret).[rfc-editor](https://www.rfc-editor.org/info/rfc8446/)
- Оно содержит ответы на расширения ClientHello, которые не влияют на криптографические параметры. Это все расширения, кроме supported_versions, key_share и связанных с PSK. Типичные примеры: ответ на SNI, выбранный ALPN (h2 или http/1.1) и max_fragment_length.[habr](https://habr.com/ru/companies/timeweb/articles/764260/)
- Раньше эти расширения шли открытым текстом, теперь они скрыты от наблюдателя.[acm](https://dl.acm.org/doi/pdf/10.17487/RFC8446)
    
**Certificate**
- Цепочка сертификатов сервера: листовой сертификат и промежуточные. Из неё клиент берёт открытый ключ сервера.[rfc-editor](https://www.rfc-editor.org/rfc/rfc9846.xml)
- Клиент проверяет, что доверяет цепочке: подпись УЦ, срок действия, соответствие имени хоста (SNI) и отзыв.
- В TLS 1.2 сертификат передавался открытым текстом, в TLS 1.3 он зашифрован.[prufen](https://prufen.ru/blog/tls-rukopozhatie)

**CertificateVerify**
- Подпись сервера, которая доказывает, что у него есть закрытый ключ от сертификата. Один только сертификат этого не доказывает, потому что его может переслать кто угодно.[rfc-editor](https://www.rfc-editor.org/info/rfc8446/)
- Подписывается хеш стенограммы рукопожатия до этого момента, то есть ClientHello, ServerHello, EncryptedExtensions и Certificate. Поэтому сообщение заодно защищает целостность рукопожатия.[protokols](https://www.protokols.ru/rfc8446/)
- Алгоритм подписи (например, rsa_pss_rsae_sha256 или ecdsa_secp256r1_sha256) выбирается из signature_algorithms клиента.
- Оно следует сразу за Certificate и стоит перед Finished.[protokols](https://www.protokols.ru/rfc8446/)

**Finished**
- Это MAC (HMAC) над хешем всей стенограммы рукопожатия. Ключ для него выводится через HKDF из базового ключа.[rfc-editor](https://www.rfc-editor.org/info/rfc8446/)
- Он подтверждает, что обе стороны получили одинаковые ключи, и привязывает личность сервера к этим ключам. В режиме PSK CertificateVerify не отправляется, и Finished дополнительно аутентифицирует рукопожатие.[rfc-editor](https://www.rfc-editor.org/rfc/rfc9846.xml)
- Он также сигнализирует конец рукопожатия: после него стороны переходят на ключи для application data.[habr](https://habr.com/ru/companies/timeweb/articles/764260/)
- Получатель должен проверить значение. При несовпадении он обрывает соединение с алертом decrypt_error.[protokols](https://www.protokols.ru/rfc8446/)


Семенов Павел, Лидер Тестирования (Сбер)

Раотаю с Антоном очень давно. Хочу отметить высокую вовлеченность в бизнес процессы команд нашего департамента. Антон ответственно относится к исполнению рабочих обязанностей, старается автомотизировать рутинные рабочие процессы внтури команды и департамента в целом.