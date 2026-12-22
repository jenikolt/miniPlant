// MINIPLANT — central content, species catalogue and interaction metadata.
// Everything the HUD and the 3D systems need to agree on lives here.

export const APP = {
  name: 'MINIPLANT',
  habitat: 'ОРАНЖЕРЕЯ «АРЕС-04»',
  sector: 'РАВНИНА УТОПИЯ · 25.1° N, 109.9° E',
  mission: 'ARES–04 / BIOREGENERATIVE',
  sol: 47,
};

export const PALETTE = {
  ink: 0x14110f,
  night: 0x090706,
  orange: 0xff7a3a,
  orangeDeep: 0xc94e22,
  amber: 0xffbf6e,
  mint: 0xa9f2c8,
  leaf: 0x59c27a,
  cyan: 0x83e6ff,
  rose: 0xff6fa8,
  violet: 0xb79bff,
  sand: 0xc97850,
  paper: 0xf4ede2,
  glass: 0xbfe4e8,
};

export const LIGHT_MODES = {
  veg: {
    id: 'veg', label: 'Вегетация', short: 'ВЕГ', accent: '#ff7ab8',
    description: 'Розово-белый спектр 450–660 нм · упор на лист',
    color: 0xff86c2,
  },
  bloom: {
    id: 'bloom', label: 'Цветение', short: 'ЦВЕТ', accent: '#ffb45e',
    description: 'Тёплый янтарный спектр · упор на плод',
    color: 0xffb45e,
  },
  night: {
    id: 'night', label: 'Дежурный', short: 'ДЕЖ', accent: '#78dcff',
    description: 'Синий дежурный контур · экономия 90%',
    color: 0x78dcff,
  },
};

export const CAMERA_LABELS = {
  overview: { label: 'Обзор', key: '1' },
  garden: { label: 'Грядки', key: '2' },
  console: { label: 'Пульт', key: '3' },
  mars: { label: 'Марс', key: '4' },
  yard: { label: 'Двор', key: '5' },
};

export const SPECIES = {
  'lettuce-green': {
    name: 'Салат латук', latin: 'Lactuca sativa', cultivar: 'Грин Оушен', group: 'ЛИСТОВАЯ',
    color: '#9fe870', light: '#ff8fc8', zone: 'DWC-рафт', hydration: 86, biomass: 420,
    cycle: '28 дней', yield: '2.4 кг/м²', note: 'Хрустящие гофрированные листья. Быстрый цикл, любит прохладный раствор и мягкий розовый свет.',
  },
  'lettuce-red': {
    name: 'Салат краснолистный', latin: 'Lactuca sativa', cultivar: 'Лолло Росса', group: 'ЛИСТОВАЯ',
    color: '#e8687f', light: '#ff8fc8', zone: 'DWC-рафт', hydration: 84, biomass: 365,
    cycle: '30 дней', yield: '2.1 кг/м²', note: 'Антоциановые пигменты дают бордовый кант. Чуть более тёплый свет усиливает окраску.',
  },
  'tomato-cherry': {
    name: 'Томат черри', latin: 'Solanum lycopersicum', cultivar: 'Красная вишня', group: 'ПАСЛЁНОВЫЕ',
    color: '#ff5a3d', light: '#ffb45e', zone: 'Trellis-лоток', hydration: 79, biomass: 1450,
    cycle: '76 дней', yield: '4.8 кг/м²', note: 'Высокорослый лидер. Опыляется виброкистью, плоды созревают кистями по 8–12 штук.',
  },
  strawberry: {
    name: 'Земляника садовая', latin: 'Fragaria × ananassa', cultivar: 'Альбион', group: 'ЯГОДНЫЕ',
    color: '#ff4f62', light: '#ffc27a', zone: 'NFT-желоба', hydration: 81, biomass: 540,
    cycle: '64 дня', yield: '3.2 кг/м²', note: 'Ремонтантный сорт. Цветёт и плодоносит одновременно; чувствительна к влажности выше 82%.',
  },
  'basil-green': {
    name: 'Базилик зелёный', latin: 'Ocimum basilicum', cultivar: 'Генуэзский', group: 'ПРЯНЫЕ',
    color: '#7bd67a', light: '#ffa0d0', zone: 'Аэро-башня', hydration: 77, biomass: 280,
    cycle: '34 дня', yield: '1.6 кг/м²', note: 'Эфирные масла концентрируются к концу светового дня. Регулярная срезка стимулирует ветвление.',
  },
  'basil-purple': {
    name: 'Базилик фиолетовый', latin: 'Ocimum basilicum', cultivar: 'Ред Рубин', group: 'ПРЯНЫЕ',
    color: '#a66be0', light: '#ffa0d0', zone: 'Аэро-башня', hydration: 75, biomass: 250,
    cycle: '36 дней', yield: '1.4 кг/м²', note: 'Тёмные листья с перечным акцентом. Богат антоцианами, ценится в свежих смесях.',
  },
  wheat: {
    name: 'Пшеница карликовая', latin: 'Triticum aestivum', cultivar: 'Апостол', group: 'ЗЛАКОВЫЕ',
    color: '#e9cf78', light: '#ffb0b8', zone: 'Стеллаж-лоток', hydration: 72, biomass: 690,
    cycle: '82 дня', yield: '5.2 кг/м²', note: 'Плотный фотосинтезирующий ковёр. Используется для кислородного контура и свежего сока.',
  },
  mint: {
    name: 'Мята перечная', latin: 'Mentha × piperita', cultivar: 'Московская', group: 'ПРЯНЫЕ',
    color: '#65d6a4', light: '#ff9acb', zone: 'Аэро-башня', hydration: 80, biomass: 230,
    cycle: '38 дней', yield: '1.1 кг/м²', note: 'Быстро разрастается корневищами в аэропонике. Держим в отдельном контуре, чтобы не заглушала соседей.',
  },
  'chili-pepper': {
    name: 'Перец острый', latin: 'Capsicum annuum', cultivar: 'Халапеньо', group: 'ПАСЛЁНОВЫЕ',
    color: '#ff8a3c', light: '#ffb45e', zone: 'NFT-желоба', hydration: 78, biomass: 610,
    cycle: '71 день', yield: '2.7 кг/м²', note: 'Компактный куст с восковыми листьями. Плоды набирают остроту при тёплом спектре и лёгком стрессе.',
  },
};

export const SPECIES_ORDER = [
  'lettuce-green', 'lettuce-red', 'tomato-cherry', 'strawberry', 'basil-green',
  'basil-purple', 'wheat', 'mint', 'chili-pepper',
];

export const INTERACTIVE = {
  growlights: {
    id: 'growlights', icon: 'sun', accent: '#ff86c2', kicker: 'СВЕТ · КОНТУР 04',
    name: 'Спектральный контур', short: 'Спектр',
    hint: 'Переключить спектр освещения', action: 'Сменить спектр',
    description: 'Светодиодные панели над грядками. Три программы: розовая — для листовой массы, янтарная — для цветения и плодов, синяя дежурная — для ночного цикла.',
    facts: [['Каналы', '450 / 525 / 660 нм'], ['Пик PPFD', 'до 720 µmol'], ['Режимы', '3 программы']],
  },
  mist: {
    id: 'mist', icon: 'mist', accent: '#8fe7ff', kicker: 'ВЛАЖНОСТЬ · АЭРОЗОЛЬ',
    name: 'Увлажняющий туман', short: 'Туман',
    hint: 'Усилить или снизить туман', action: 'Усилить туман',
    description: 'Ультразвуковой генератор гонит стерильную воду через форсунки над грядками. Мелкодисперсный туман поднимает влажность к 84% и снижает стресс листьев.',
    facts: [['Капли', '4–9 мкм'], ['Расход', '0.4 л/ч'], ['Цель RH', '82–86%']],
  },
  pump: {
    id: 'pump', icon: 'drop', accent: '#ffb45e', kicker: 'ПИТАНИЕ · КОНТУР A/B',
    name: 'Насос и дозатор', short: 'Полив',
    hint: 'Запустить цикл питания', action: 'Запустить цикл',
    description: 'Перистальтический насос прокачивает раствор через NFT-лотки и DWC-рафт. Во время цикла дозируются компоненты A и B, выравнивается pH и EC.',
    facts: [['Контур', 'DWC + NFT'], ['Цикл', '5 секунд'], ['Дозирование', 'A / B / pH−']],
  },
  console: {
    id: 'console', icon: 'terminal', accent: '#a9f2c8', kicker: 'УПРАВЛЕНИЕ · ARES-04',
    name: 'Пульт агронома', short: 'Пульт',
    hint: 'Приблизить терминал', action: 'Приблизить пульт',
    description: 'Главный терминал смены: климат, спектр, карта грядок и журнал операций. Живые показатели синхронизированы с датчиками оранжереи.',
    facts: [['Телеметрия', '12 каналов'], ['Задержка', '0.8 с'], ['Смена', 'Бортовое время']],
  },
};

Object.assign(INTERACTIVE, {
  drone: {
    id: 'drone', icon: 'drone', accent: '#a9f2c8', kicker: 'АГРОДРОН · «ШМЕЛЬ»',
    name: 'Дрон-агроном', short: 'Дрон', hint: 'Отправить дрон', action: 'Обойти растения',
    description: 'Сканирует листья, опыляет цветы и снимает урожай. При давлении внутри модуля и гравитации 0,38 g ему хватает четырёх маленьких винтов.',
    facts: [['Масса', '1,9 кг'], ['Вес на Марсе', '7,1 Н'], ['Камеры', 'RGB + NIR']],
  },
  rover: {
    id: 'rover', icon: 'rover', accent: '#ffb45e', kicker: 'ВНЕШНИЙ КОНТУР · BAY-02',
    name: 'Ровер «Тополь»', short: 'Ровер', hint: 'Отправить в рейс', action: 'Отправить за грунтом',
    description: 'Шестиколёсная лаборатория. Выезжает задним ходом по своей колее к дюнам, берёт пробу реголита и возвращается на стоянку.',
    facts: [['Подвеска', 'rocker-bogie'], ['Колёса', '6 × 0,8 м'], ['Плечо', '40 м']],
  },
  comms: {
    id: 'comms', icon: 'signal', accent: '#8fe7ff', kicker: 'СВЯЗЬ · X-ДИАПАЗОН',
    name: 'Мачта дальней связи', short: 'Связь', hint: 'Написать на Землю', action: 'Отправить отчёт',
    description: 'Сигнал идёт до Земли 12 минут, ещё 12 минут идёт ответ. Включите ускорение времени, чтобы дождаться его быстрее.',
    facts: [['Частота', '8,4 ГГц'], ['Туда-обратно', '24 мин'], ['Дистанция', '1,44 а.е.']],
  },
  solar: {
    id: 'solar', icon: 'battery', accent: '#ffcf7a', kicker: 'ЭНЕРГИЯ · PV-04',
    name: 'Солнечная ферма', short: 'Энергия', hint: 'Очистить панели', action: 'Сдуть пыль',
    description: 'Двенадцать панелей дают до 4,8 кВт в полдень. Пыль и буря снижают выработку, ночью модуль живёт на батарее и РИТЭГ.',
    facts: [['Пик', '4,8 кВт'], ['Батарея', '36 кВт·ч'], ['РИТЭГ', '1,3 кВт']],
  },
});

export const EARTH_REPLIES = [
  'Земля: отчёт принят. Салат выглядит лучше, чем в нашем климатроне.',
  'Земля: данные получены, динамика роста в норме. Привет бригаде «Утопия»!',
  'Земля: телеметрия чистая. Просим пробу грунта с дальней дюны.',
  'Земля: принято. Рецепт салата с земляникой отправлен следующим пакетом.',
];

export const HOTSPOTS = [
  { id: 'growlights', type: 'interactive', icon: 'sun', label: 'Спектр' },
  { id: 'mist', type: 'interactive', icon: 'mist', label: 'Туман' },
  { id: 'pump', type: 'interactive', icon: 'drop', label: 'Полив' },
  { id: 'console', type: 'interactive', icon: 'terminal', label: 'Пульт' },
  { id: 'scan', type: 'scan', icon: 'scan', label: 'Скан' },
  { id: 'drone', type: 'interactive', icon: 'drone', label: 'Дрон' },
  { id: 'rover', type: 'interactive', icon: 'rover', label: 'Ровер', view: 'yard' },
  { id: 'comms', type: 'interactive', icon: 'signal', label: 'Связь', view: 'yard' },
  { id: 'solar', type: 'interactive', icon: 'battery', label: 'Энергия', view: 'yard' },
];

export const LOADING_STEPS = [
  'Инициализация среды оранжереи',
  'Синхронизация датчиков климата',
  'Калибровка спектральных контуров',
  'Запуск контура регенерации воды',
  'Открытие обзора на равнину Утопия',
];

export const INITIAL_LOG = [
  { text: 'Смена принята. Все контуры в норме.', tone: 'ok' },
  { text: 'Раствор A/B стабилизирован: pH 6.1, EC 1.8.', tone: 'info' },
  { text: 'Пылевая буря слабеет, видимость 4.2 км.', tone: 'warn' },
];
