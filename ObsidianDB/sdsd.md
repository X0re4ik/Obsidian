
1) Создание своего собственного центра сертфиикации
```bash
openssl req -new -x509 -days 3650 -nodes \
  -subj "/CN=MQTT-Root-CA" \
  -keyout ca.key -out ca.crt
```

source /opt/ros/humble/setup.bash
cd ~/X0re4ik/projects/ksivi

# собрать только пакет
colcon build --packages-select ksivi_teleop_bridge

# подхватить install
source install/setup.bash

# запустить
ros2 run ksivi_teleop_bridge teleop_bridge --ros-args \
  --params-file ksivi_teleop_bridge/config/teleop_bridge.yaml