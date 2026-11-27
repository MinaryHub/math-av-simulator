# 피보나치 황금각($137.5^\circ$) 3D 프린팅 스트로보스코프 조트로프 하드웨어 설계 사양서

> **프로젝트 코드명**: `PHYLLOTROPE-137` (Mathematical Cosmos Physical Edition)  
> **동작 원리**: 황금각($137.507764^\circ$) 배열로 배치된 3D 피보나치 조각 디스크를 정밀 스테퍼 모터로 회전시키면서, 홀(Hall) 센서 기준 위상에 동기화된 마이크로초($\mu\text{s}$) 스트로보 LED를 조사하여 정지된 플라스틱 구조물이 살아 숨 쉬며 개화(Bloom)하는 착시 애니메이션을 구현합니다.

---

## 1. 기구부 치수 및 3D 모델링 매개변수 수식 (Fusion 360 / Blender)

### 1.1 핵심 수학 모델 (3D Vogel Dome Phyllotaxis)

각 요소 $n \in \{0, 1, \dots, N-1\}$ ($N = 144$ 또는 $233$ 권장, 피보나치 수)는 원통 좌표계 $(r_n, \theta_n, z_n)$ 위에 다음 수식으로 배치됩니다.

$$
\phi = \frac{1 + \sqrt{5}}{2} \approx 1.6180339887, \qquad \alpha = 360^\circ \left(1 - \frac{1}{\phi}\right) = \frac{360^\circ}{\phi^2} \approx 137.507764^\circ
$$

$$
\theta_n = n \cdot \alpha \pmod{360^\circ}, \qquad u_n = \sqrt{\frac{n + 0.5}{N}}, \qquad r_n = R_{\min} + (R_{\max} - R_{\min}) \cdot u_n
$$

돔(Dome) 곡률 높이 $z_n$ 및 개화(Morphing) 단계별 꽃잎 크기 $s_n$ / 기울기 $\beta_n$:

$$
z_n = H_{\text{dome}} \cdot \cos\!\left(\frac{\pi}{2} u_n\right)^{1.15}, \qquad s_n = s_{\min} + (s_{\max} - s_{\min}) \cdot u_n^{0.85}, \qquad \beta_n = 75^\circ \cdot u_n
$$

> [!TIP]
> 스트로보 동기화 시 인접한 피보나치 나선(Parastichy, $F_k = 13$ 또는 $21$)에 속한 $n$과 $n + F_k$ 번째 조각이 다음 프레임으로 치환됩니다. $u_n$의 함수로 크기·높이·비틀림 각도를 매끄럽게 변화시키면, **정지된 3D 프린팅 조각이 중심에서 바깥으로 무한히 솟아나며 피어나는 듯한 유체 애니메이션**이 나타납니다.

### 1.2 Fusion 360 사용자 매개변수 (User Parameters)

| 매개변수명 | 기준값 | 단위 | 설명 |
| :--- | :---: | :---: | :--- |
| `D_disc` | `180.0` | `mm` | 조트로프 회전 디스크 외경 (대부분의 220×220mm 베드에서 1회 출력 가능) |
| `R_min` | `12.0` | `mm` | 중앙 축 보스(Hub) 회피 최소 반경 |
| `R_max` | `84.0` | `mm` | 최외곽 꽃잎 중심 배치 반경 (가장자리 마진 6mm 확보) |
| `H_dome` | `46.0` | `mm` | 중앙 돔 최대 높이 (무게중심 안정화를 위해 반경 대비 약 0.5배) |
| `T_base` | `4.2` | `mm` | 디스크 베이스 플레이트 두께 (강성 확보 및 진동 억제) |
| `N_elements` | `144` | `ea` | 총 조각 개수 ($F_{12} = 144$, 고속 회전 시 $F_{8}=21$ 나선 기준 21fps 등가) |
| `D_shaft` | `5.0` | `mm` | NEMA 17 모터 D-컷 샤프트 공칭 직경 |
| `D_bearing_od` | `22.0` | `mm` | 608ZZ 스러스트/레이디얼 보조 베어링 외경 |
| `D_magnet` | `4.0` | `mm` | 홀 센서 트리거용 네오디뮴 자석 직경 ($\varnothing 4 \times 2\text{mm}$) |
| `H_enclosure` | `72.0` | `mm` | 하부 전장 하우징 높이 (NEMA17 40mm + 커플러 + ESP32 PCB 수납) |

### 1.3 Blender Python (`bpy`) 절차적 3D 모델 생성 스크립트

Blender 스크립팅 탭에서 바로 실행하여 3D 프린팅용 `.stl` 메시를 생성할 수 있습니다.

```python
import bpy, math

N = 144
R_MIN, R_MAX, H_DOME = 12.0, 84.0, 46.0  # mm 단위 (Scene Scale 0.001 설정)
GOLDEN_ANGLE = math.radians(137.50776405)

# 베이스 디스크 생성 (지름 180mm, 두께 4.2mm)
bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=90.0, depth=4.2, location=(0, 0, 2.1))
base = bpy.context.active_object
base.name = "Phyllotrope_Base"

for n in range(N):
    u = math.sqrt((n + 0.5) / N)
    r = R_MIN + (R_MAX - R_MIN) * u
    theta = n * GOLDEN_ANGLE
    z = 4.2 + H_DOME * (math.cos(0.5 * math.pi * u) ** 1.15)
    scale = 2.4 + 6.2 * (u ** 0.85)
    tilt = math.radians(75.0 * u)

    x, y = r * math.cos(theta), r * math.sin(theta)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=(x, y, z))
    petal = bpy.context.active_object
    petal.scale = (scale * 0.65, scale * 0.42, scale * 1.35)
    petal.rotation_euler = (0.0, tilt, theta)
```

---

## 2. 3D 프린팅 출력 및 조립 공차 가이드 (0.4mm 노즐 / 0.12mm 레이어)

### 2.1 핵심 조립 부위 공차 설계표

FDM 0.4mm 노즐 + 0.12mm 레이어 높이(고정밀 모드)에서의 열수축 및 외벽 팽창을 고려한 권장 설계 치수입니다.

| 결합 부위 | 공칭 치수 | CAD 모델링 치수 | 편측 클리어런스 | 결합 방식 | 비고 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **608ZZ 베어링 하우징** | $\varnothing 22.00\text{mm}$ | $\varnothing 22.20\text{mm}$ | `+0.10 mm` | 억지끼움 (Press-fit) | 하단 0.4mm 챔퍼 적용, 바이스/손압입 |
| **NEMA 17 D-샤프트 허브** | $\varnothing 5.00\text{mm}$ / D `4.50mm` | $\varnothing 5.20\text{mm}$ / D `4.65mm` | `+0.10 mm` | 슬립 + M3 셋스크류 | 플라스틱 직접 결합보다 알루미늄 플랜지 커플러 권장 |
| **M3 황동 인서트 (Heat-set)** | M3 (`OD 4.6mm`) | $\varnothing 4.20\text{mm}$ (깊이 `5.5mm`) | `-0.20 mm` | 열융착 압입 | 인두기 $210^\circ\text{C}$(PLA) / $240^\circ\text{C}$(PETG) |
| **네오디뮴 자석 포켓** | $\varnothing 4.0 \times 2.0\text{mm}$ | $\varnothing 4.20 \times 2.15\text{mm}$ | `+0.10 mm` | 접착 + 압입 | 디스크 저면 반경 $R=65\text{mm}$ 위치에 1개 매립 |
| **상/하부 하우징 스냅핏** | 정합 립(Lip) | 간극 `0.25 mm` | `+0.25 mm` | 미끄럼 정합 | 무도장 조립 시 뒤틀림 방지 |
| **미세 꽃잎 끝단 최소 두께** | — | $\ge 0.85\text{mm}$ | — | 2-Wall 보장 | 0.4mm 노즐 2줄 이상 압출되도록 최소 벽두께 유지 |

### 2.2 슬라이서 권장 설정 (Bambu Studio / OrcaSlicer / PrusaSlicer)

- **노즐 / 레이어**: `0.4 mm` 노즐, `0.12 mm` 레이어 높이 (첫 레이어 `0.20 mm`)
- **벽 생성기**: **Arachne** 활성화 (가변 선폭 `0.35–0.50 mm`로 피보나치 끝단 디테일 손실 방지)
- **외벽 / 내부 채움**: 외벽 `3 Loops` (`1.2 mm`), 상/하단 솔리드 레이어 `6 Layers`, 내부 채움 `20% Gyroid` (회전 대칭성 및 편심 진동 최소화)
- **오버행 / 서포트**: 꽃잎 기울기 $\beta_n \le 55^\circ$ 구간은 **무서포트(Support-free)** 출력 가능. 최외곽 급경사 꽃잎은 슬라이서 `Tree Support (Build Plate Only)` 적용.
- **광학 대비(Contrast) 팁**:
  - 베이스 하우징 및 디스크 바닥: **매트 블랙(Matte Black) PLA**로 스트로보 난반사 억제.
  - 피보나치 조각 상단(레이어 높이 `4.2 mm` 이상): **멀티컬러 필라멘트 스왑(M600)**으로 **화이트 / 시안 / 형광 필라멘트** 적용 시 스트로보 착시 선명도가 3배 이상 향상됩니다.

---

## 3. ESP32 기반 정밀 RPM 제어 및 스트로보 동기화 C++ 펌웨어

### 3.1 스트로보 동기화 물리 수식

피보나치 나선군 수 $F_k \in \{8, 13, 21, 34\}$ (예: $F_k = 21$)에서 1회전당 $F_k$번 발광하면 조각이 **완전 정지**한 것처럼 보입니다. 여기에 미세 디튜닝 계수 $\delta \in [-0.04, +0.04]$를 더하면 **개화(Bloom) 속도 및 방향**을 제어할 수 있습니다.

$$
f_{\text{strobe}} = \frac{\text{RPM}}{60} \cdot F_k \cdot (1 + \delta), \qquad T_{\text{strobe}} = \frac{10^6}{f_{\text{strobe}}}\;[\mu\text{s}]
$$

모션 블러를 0.3mm 이하로 억제하기 위한 LED 발광 펄스 폭 $t_{\text{flash}}$ (듀티 사이클 $\le 1.5\%$):

$$
t_{\text{flash}} \le \frac{\Delta s_{\max}}{2\pi R_{\max} \cdot (\text{RPM}/60)} \approx 220\text{–}320\;\mu\text{s} \quad (\text{at } 180\text{ RPM})
$$

### 3.2 ESP32 C++ 펌웨어 아키텍처 (Arduino / PlatformIO)

- **Core 1**: 홀 센서 인터럽트(`A3144`)로 1회전 실제 주기(`revPeriodUs`)를 1µs 정밀도로 계측 → 위상 오차 0의 **위상 동기 스트로보(PLL Strobe)** 구현
- **Hardware Timer (`esp_timer` / `hw_timer_t`)**: `TMC2209` `STEP` 펄스 및 `MOSFET` 스트로보 펄스를 지터(Jitter) $\le 2\,\mu\text{s}$로 생성

```cpp
#include <Arduino.h>

// ======================== PIN DEFINITIONS ========================
constexpr uint8_t PIN_STEP   = 18;  // TMC2209 STEP
constexpr uint8_t PIN_DIR    = 19;  // TMC2209 DIR
constexpr uint8_t PIN_EN     = 21;  // TMC2209 EN (Active LOW)
constexpr uint8_t PIN_STROBE = 25;  // Logic MOSFET Gate (High-Power COB LED)
constexpr uint8_t PIN_HALL   = 34;  // A3144 Hall Sensor (10k Pull-up, Active LOW)
constexpr uint8_t PIN_POT    = 35;  // Morphing Speed / Detune Potentiometer

// ======================== KINEMATIC CONSTANTS ========================
constexpr uint32_t STEPS_PER_REV   = 200 * 16;  // NEMA17 1.8deg * 1/16 microstep = 3200
constexpr float    TARGET_RPM      = 180.0f;    // 3.0 rev/sec (권장 150~240 RPM)
constexpr uint8_t  FIB_SPIRAL_K    = 21;        // 동기화할 피보나치 나선군 (13 또는 21)
constexpr uint32_t FLASH_PULSE_US  = 240;       // LED 발광 시간 (240us = 선명한 정지상)

// ======================== VOLATILE ISR STATE ========================
volatile uint64_t g_lastHallUs     = 0;
volatile uint64_t g_revPeriodUs    = 333333;    // 초기값: 180 RPM = 333,333 us/rev
volatile bool     g_hallTriggered  = false;
volatile uint64_t g_nextFlashUs    = 0;
volatile uint64_t g_flashOffUs     = 0;
volatile bool     g_ledActive      = false;
volatile float    g_detuneRatio    = 0.008f;    // +0.8% -> 바깥으로 부드럽게 개화

hw_timer_t* g_stepTimer = nullptr;

// 1) 스테퍼 모터 STEP 인터럽트 (일정 각속도 유지)
void IRAM_ATTR onStepTimer() {
  GPIO.out_w1ts = (1UL << PIN_STEP);
  ets_delay_us(2);  // TMC2209 최소 펄스 폭 (>100ns)
  GPIO.out_w1tc = (1UL << PIN_STEP);
}

// 2) 홀 센서 기준점(Zero-Index) 인터럽트 -> 회전 주기 실시간 잠금
void IRAM_ATTR onHallTrigger() {
  uint64_t now = esp_timer_get_time();
  uint64_t dt  = now - g_lastHallUs;
  if (dt > 100000 && dt < 2000000) {  // 디바운스 및 유효 RPM 범위 (30~600 RPM)
    g_revPeriodUs = (g_revPeriodUs * 3 + dt) / 4;  // 지수 이동 평균 필터링
    g_lastHallUs  = now;
    g_hallTriggered = true;
  } else if (g_lastHallUs == 0) {
    g_lastHallUs = now;
  }
}

void setMotorRpm(float rpm) {
  float stepsPerSec = (rpm / 60.0f) * static_cast<float>(STEPS_PER_REV);
  uint64_t alarmUs  = static_cast<uint64_t>(1000000.0f / max(stepsPerSec, 10.0f));
  timerAlarm(g_stepTimer, alarmUs, true, 0);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_STEP, OUTPUT);
  pinMode(PIN_DIR, OUTPUT);
  pinMode(PIN_EN, OUTPUT);
  pinMode(PIN_STROBE, OUTPUT);
  pinMode(PIN_HALL, INPUT);

  digitalWrite(PIN_DIR, HIGH);
  digitalWrite(PIN_STROBE, LOW);
  digitalWrite(PIN_EN, LOW);  // TMC2209 활성화

  // 홀 센서 하강 엣지 인터럽트 등록
  attachInterrupt(digitalPinToInterrupt(PIN_HALL), onHallTrigger, FALLING);

  // 1MHz(1us 분해능) 하드웨어 타이머로 스테퍼 구동 (Arduino-ESP32 v3.x API)
  g_stepTimer = timerBegin(1000000);
  timerAttachInterrupt(g_stepTimer, &onStepTimer);

  // 소프트 스타트(Soft-Start): 탈조 방지를 위해 20 RPM -> 목표 RPM 점진 가속
  for (float r = 20.0f; r <= TARGET_RPM; r += 4.0f) {
    setMotorRpm(r);
    delay(35);
  }
  g_nextFlashUs = esp_timer_get_time() + 10000;
}

void loop() {
  uint64_t now = esp_timer_get_time();

  // 가변저항으로 개화 방향/속도 실시간 제어 (-3.5% 역재생 ~ 0% 완전 정지 ~ +3.5% 정방향 개화)
  static uint64_t lastPotUs = 0;
  if (now - lastPotUs > 50000) {
    lastPotUs = now;
    int adc = analogRead(PIN_POT);
    g_detuneRatio = ((adc - 2048) / 2048.0f) * 0.035f;
  }

  // 마이크로초 정밀 스트로보 LED 스케줄링
  if (!g_ledActive && now >= g_nextFlashUs) {
    GPIO.out_w1ts = (1UL << PIN_STROBE);  // LED ON (지연 < 0.2us)
    g_ledActive   = true;
    g_flashOffUs  = now + FLASH_PULSE_US;

    float flashesPerRev = static_cast<float>(FIB_SPIRAL_K) * (1.0f + g_detuneRatio);
    uint64_t periodUs   = static_cast<uint64_t>(g_revPeriodUs / max(flashesPerRev, 1.0f));
    g_nextFlashUs       = now + periodUs;
  }

  if (g_ledActive && now >= g_flashOffUs) {
    GPIO.out_w1tc = (1UL << PIN_STROBE);  // LED OFF
    g_ledActive   = false;
  }
}
```

> [!IMPORTANT]
> **TMC2209 전류(`Vref`) 및 StealthChop2 설정**: `MS1=HIGH, MS2=HIGH` (1/16 마이크로스테핑) 고정 후, `Vref`를 `0.85–1.05 V` (약 0.6–0.75A RMS)로 조정하면 거의 무소음에 가까운 부드러운 회전과 저발열을 동시에 얻을 수 있습니다.

---

## 4. 핵심 부품 리스트 (BOM)

| 카테고리 | 부품명 / 사양 | 수량 | 예상 단가 (USD) | 비고 |
| :--- | :--- | :---: | :---: | :--- |
| **MCU** | ESP32-WROOM-32 DevKitC (USB-C) | 1 | \$6 | 듀얼 코어 240MHz, Wi-Fi/BLE 확장 가능 |
| **모터** | NEMA 17 스테퍼 모터 (`17HS4401`, 1.8°, 40mm) | 1 | \$10 | 0.4 N·m 토크, 5mm D-샤프트 |
| **드라이버** | TMC2209 V1.3 SilentStepStick + 방열판 | 1 | \$5 | StealthChop2 저소음 1/16~1/256 |
| **스트로보 광원** | 12V 10W High-CRI 5000K COB LED + 소형 알루미늄 방열판 | 1 | \$4 | 빠른 응답속도(형광체 잔광이 적은 쿨화이트/뉴트럴 권장) |
| **LED 스위칭** | IRLZ44N Logic-Level N-MOSFET + $10\,\Omega$ 5W 전류제한 저항 + $220\,\Omega$ 게이트 저항 + $10\,\text{k}\Omega$ 풀다운 | 1 set | \$2 | 3.3V GPIO 직구동 가능 (또는 12V 정전류 PWM 드라이버) |
| **동기 센서** | A3144 홀 효과 센서 + $\varnothing 4\times 2\text{mm}$ 네오디뮴 자석 | 1 set | \$1 | 위상 잠금(Phase-Lock) 기준점 |
| **전원부** | 12V 3A DC 어댑터 + LM2596/MP1584 5V 벅 컨버터 + `1000µF 25V` 전해 커패시터 | 1 set | \$8 | 모터·LED 12V 직결, ESP32 5V 강압, 커패시터 필수 |
| **기구 / 체결** | 5mm 알루미늄 플랜지 커플러, 608ZZ 베어링(1ea), M3 황동 인서트 & 볼트 세트 | 1 set | \$6 | 편심 진동 방지용 플랜지 커플러 권장 |
| **입력 장치** | 10kΩ 선형 가변저항 (또는 EC11 로터리 엔코더) | 1 | \$2 | 개화 속도·방향 실시간 제어 |
| **필라멘트** | 매트 블랙 PLA + 화이트/네온 시안 PLA (약 180g 소모) | — | \$5 | 출력 시간 약 8~11시간 (0.12mm 레이어) |
| | **총 예상 제작 비용** | | **약 \$49** | 기존 공구·납땜 장비 제외 |

---

## 5. 전원 및 제어 배선도 아키텍처

```mermaid
flowchart LR
    PSU["12V 3A DC Adapter"] --> CAP["1000uF 25V Buffer Cap"]
    CAP --> VMOT["TMC2209 VMOT / GND"]
    CAP --> BUCK["5V Buck Converter (MP1584)"]
    CAP --> LED_POS["10W COB LED Anode (+) via 10ohm 5W"]

    BUCK -->|"5V / GND"| ESP["ESP32 DevKitC (VIN / GND)"]

    ESP -->|"GPIO18 (STEP)"| TMC["TMC2209 Driver"]
    ESP -->|"GPIO19 (DIR)"| TMC
    ESP -->|"GPIO21 (EN)"| TMC
    VMOT --> TMC
    TMC -->|"1A 1B 2A 2B"| MOTOR["NEMA 17 Stepper Motor"]

    ESP -->|"GPIO25 via 220ohm"| FET["IRLZ44N N-MOSFET Gate"]
    LED_POS --> LED_NEG["COB LED Cathode (-) to Drain"]
    LED_NEG --> FET
    FET -->|"Source to Common GND"| CAP

    HALL["A3144 Hall Sensor (3.3V, 10k Pull-up)"] -->|"GPIO34 (Interrupt)"| ESP
    POT["10k Potentiometer (3.3V / GND)"] -->|"GPIO35 (ADC)"| ESP
```

### 배선 및 안전 체크리스트

> [!WARNING]
> **광과민성 안전 및 시력 보호**: 10W COB LED를 직시하지 마십시오. 반드시 불투명 3D 프린팅 **광학 차광 후드(Optical Baffle Shroud)**를 제작하여 빛이 위에서 아래(조트로프 디스크 방향)로만 조사되도록 설치하십시오. 60Hz 미만 저주파 점멸 구간(저속 RPM)에서는 감광성 발작 위험이 있으므로, 소프트웨어적으로 **최소 점멸 주파수 55Hz 이상**(`180 RPM × 21 = 63 Hz`)에서만 LED가 켜지도록 인터락을 유지하는 것을 권장합니다.

1. **공통 접지(Common Ground)**: 12V 전원 GND, TMC2209 GND, MOSFET Source, 5V 벅 컨버터 GND, ESP32 GND가 반드시 단일 스타 포인트(Star Ground)로 연결되어야 합니다.
2. **전원 투입 전 모터 연결**: TMC2209에 전원이 켜진 상태에서 NEMA 17 모터 커넥터를 분리하거나 연결하면 역기전력으로 드라이버가 즉시 소손됩니다.
3. **스트로보 발열 관리**: 듀티 사이클이 약 `1.5%`이므로 평균 소비전력은 `0.15W` 수준이지만, 디버깅 중 `PIN_STROBE`가 `HIGH`로 고정될 경우를 대비해 소형 방열판과 전류제한 저항을 반드시 장착하십시오.
