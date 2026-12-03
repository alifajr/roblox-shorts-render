# Roblox Toolbox Exported Assets (`roblox-remotion`)

Экспортировано напрямую из **Roblox Studio (Creator Store / Toolbox)** через MCP. Все сторонние скрипты из моделей Toolbox предварительно удалены для чистоты и безопасности. В самой Roblox Studio копия отсортированных моделей сохранена в `ReplicatedStorage.ExportedToolboxAssets`.

## Структура папок

```text
assets/
├── manifest.json                 # Полный индекс всех ассетов, Roblox Asset ID и путей
├── characters/
│   ├── r6/                       # 9 R6 персонажей (базовые, горожане, мэр, полицейский)
│   │   ├── Basic_Dummy_R6/
│   │   ├── Basic_Female_Dummy_R6/
│   │   ├── Basic_Noob_R6/
│   │   ├── Citizen_Bacon_Man_R6/
│   │   ├── Citizen_Builder_R6/
│   │   ├── Citizen_Man_R6/
│   │   ├── Mayor_Noob_Suit/
│   │   ├── Mayor_Suit_NPC/
│   │   └── Police_Officer_R6/
│   └── r15/                      # 4 R15 персонажа (горожане, учитель, полицейский)
│       ├── Citizen_Civilian_R15/
│       ├── Citizen_Teacher_R15/
│       ├── Citizen_Woman_R15/
│       └── Police_Officer_R15/
├── hairstyles/                   # 8 отдельных причёсок (мужские и женские)
│   ├── Hair_Bacon_Brown/
│   ├── Hair_Black_Girl/
│   ├── Hair_Black_Messy_Anime/
│   ├── Hair_Blonde/
│   ├── Hair_Blonde_Bob/
│   ├── Hair_Brown_Floof/
│   ├── Hair_Brown_Girl/
│   └── Hair_Cute_Girl/
├── faces/
│   ├── packs/                    # 4 пака лиц-эмоций в формате .rbxm + превью
│   │   ├── Animation_Faces_Pack.rbxm
│   │   ├── Deyis_Face_Pack.rbxm
│   │   ├── Facepack_Expressions.rbxm
│   │   └── Painters_Face_Pack_V1.rbxm
│   └── emotions/                 # 128 отдельных PNG-текстур лиц/эмоций (с прозрачностью)
│       ├── animation_faces/      # 24 PNG
│       ├── deyis_pack/           # 74 PNG
│       ├── expressions/          # 18 PNG
│       └── painters_pack/        # 12 PNG
└── accessories/                  # 2 пака головных уборов и аксессуаров
    ├── Hat_Pack_Bundle/          # 26/27 мешей + текстуры
    └── Kintozi_Hat_Pack/         # 8/8 мешей + текстуры
└── outfits/                      # 20 тел с одеждой (БЕЗ лиц и БЕЗ причёсок) для сидов персонажей!
    ├── Outfit_Mayor_Tuxedo/      # смокинг мэра
    ├── Outfit_Businessman_Suit/  # серый деловой костюм
    ├── Outfit_Dark_Suit_Jacket/  # тёмный пиджак
    ├── Outfit_Office_RedTie/     # белая рубашка + красный галстук
    ├── Outfit_Police_Blue/       # синяя полицейская форма
    ├── Outfit_Police_Dark/       # тёмная форма патрульного
    ├── Outfit_Security_Guard/    # форма охранника
    ├── Outfit_Doctor_LabCoat/    # белый халат врача + ручки
    ├── Outfit_Hospital_Patient/  # больничная пижама
    ├── Outfit_Teacher_Suspenders/# рубашка с подтяжками и бабочкой
    ├── Outfit_School_Blazer_Girl/# школьная форма (синий пиджак + клетчатая юбка)
    ├── Outfit_School_Cardigan/   # школьный кардиган с бантом
    ├── Outfit_Street_Hoodie_Green/# зелёное стритвир-худи
    ├── Outfit_Casual_GreyHoodie/ # серое худи + джинсы
    ├── Outfit_Casual_Bacon_Jacket/# куртка + футболка + джинсы
    ├── Outfit_Waiter_Vest/       # жилет официанта / дворецкого
    ├── Outfit_Chef_Checkered/    # китель повара
    ├── Outfit_Worker_HiVis/      # светоотражающий жилет рабочего
    ├── Outfit_Mechanic_Coveralls/# комбинезон механика
    └── Outfit_Pilot_Captain/     # форма пилота / капитана
```

## Сиды персонажей в Three.js (`assets/outfits/`)

Каждый `.glb` в `assets/outfits/<OutfitName>/` уже **готов к анимации и сборке сидов** в Three.js / `@react-three/fiber` / Remotion:
- Смотрит вперёд по **`+Z`**, ноги стоят ровно на `y = 0`.
- **Одежда (`Shirt` + `Pants`) запечена прямо в UV** всех 6 граней торса, рук и ног.
- **Голова пустая** (без лица и без волос), но с готовыми точками крепления и суставами:
  - Суставы для анимации: `NeckPivot`, `LeftShoulder`, `RightShoulder`, `LeftHip`, `RightHip`
  - Точки крепления (пустые узлы внутри `NeckPivot`): `FaceMount` (спереди головы `+Z`, вешать любой PNG из `assets/faces/emotions/`) и `HairMount` (на макушке, вешать любой `.glb` из `assets/hairstyles/`).

## Что лежит внутри папки каждого ассета

- `*.rbxm` — оригинальная бинарная модель Roblox Studio (можно перетащить обратно в Studio).
- `*.glb` — готовая 3D-модель glTF 2.0 со встроенными текстурами и именованными узлами частей тела (`Head`, `Torso`, `UpperTorso`, `Handle` и т. д.) для Three.js / `@remotion/three`.
- `preview.png` — превью 420×420.
- `textures/` — отдельные PNG-текстуры (рубашки, штаны, лица, текстуры волос и шляп).
- `metadata.json` — Roblox Asset ID, тип рига (`R6`/`R15`), список текстур и статистика мешей.

> **Примечание по приватным мешам:** у 3 ассетов (`Mayor_Suit_NPC`, `Hair_Brown_Girl`, `Hair_Black_Girl`) часть исходных `.mesh` файлов на стороне Roblox закрыта правами доступа (`401`), поэтому их полная оригинальная геометрия сохранена в `.rbxm`, а в `.glb` для закрытых частей использован базовый примитив. У остальных 20 моделей (включая всех R15-персонажей, полицейских, 6 причёсок и оба пака шляп) в `.glb` экспортированы точные исходные 3D-меши.
