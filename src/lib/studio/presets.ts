import type { Mode, Ratio } from "./types";
import type { SeriesKey } from "./series";

export interface Preset {
  title: string;
  /** Имя файла в `public/demo`. */
  picture: string;
  ratio?: Ratio;
  prompt?: string;
  /** Для настоящей генерации, где нет персонажей. */
  livePrompt?: string;
  style?: string;
  camera?: string;
  series?: SeriesKey;
}

export const PRESETS: Record<Mode, Preset[]> = {
  photo: [
    {
      title: "Портрет в кафе",
      picture: "cafe",
      ratio: "4:5",
      style: "Плёнка",
      prompt:
        "Портрет @я за столиком у окна кафе, утренний свет, зелень на подоконнике, лёгкое плёночное зерно",
      livePrompt:
        "Портрет девушки за столиком у окна кафе, утренний свет, зелень на подоконнике, лёгкое плёночное зерно",
    },
    {
      title: "Реклама кофейни",
      picture: "coffee",
      ratio: "1:1",
      prompt:
        "Чашка капучино на деревянном столе, мягкий утренний свет, много воздуха, место для логотипа кофейни",
    },
    {
      title: "Кот у витрины",
      picture: "catwin",
      ratio: "4:5",
      prompt: "Рыжий кот смотрит сквозь стекло витрины, мягкий дневной свет, кинематографичный кадр",
    },
    {
      title: "Фургон в стиле 60-х",
      picture: "van",
      ratio: "4:5",
      style: "60-е",
      prompt: "Голубой фургон крупным планом, лето 1965 года, выцветшая цветная плёнка",
    },
    {
      title: "Открытка из отпуска",
      picture: "santorini",
      ratio: "16:9",
      prompt: "Белые домики над морем, синие купола, полдень, надпись «Привет с моря»",
    },
    {
      title: "Предметка для магазина",
      picture: "flatlay",
      ratio: "1:1",
      style: "Студия",
      prompt: "Раскладка на графитовом фоне: ноутбук, камера, блокнот, вид сверху, мягкие тени",
    },
    {
      title: "Питомец на обложке",
      picture: "dog",
      ratio: "4:5",
      style: "Студия",
      prompt: "Портрет собаки на белом фоне, журнальная обложка, студийный свет",
    },
  ],
  video: [
    {
      title: "Трамвай в старом городе",
      picture: "tram",
      ratio: "9:16",
      camera: "Наезд",
      prompt: "Жёлтый трамвай поднимается по узкой улице, вечерний свет, камера медленно наезжает",
    },
    {
      title: "Пар над чашкой",
      picture: "coffee",
      ratio: "1:1",
      camera: "Статично",
      prompt: "Пар поднимается над чашкой кофе, солнечный луч на столе, камера неподвижна",
    },
    {
      title: "Каноэ на озере",
      picture: "canoe",
      ratio: "16:9",
      camera: "Облёт",
      prompt: "Каноэ у берега бирюзового озера, камера облетает лодки, тихий плеск воды",
    },
    {
      title: "Сияние над лесом",
      picture: "aurora",
      ratio: "16:9",
      camera: "Панорама",
      prompt: "Северное сияние переливается над елями, таймлапс, медленная панорама",
    },
    {
      title: "Закат на пирсе",
      picture: "pier",
      ratio: "16:9",
      camera: "Наезд",
      prompt: "Розовый закат над старым пирсом, камера идёт вперёд к воде",
    },
    {
      title: "Ретро-поездка",
      picture: "wheel",
      ratio: "9:16",
      camera: "С рук",
      prompt: "Руль ретро-автомобиля, за окном проносятся деревья, лето, съёмка с рук",
    },
    {
      title: "Город просыпается",
      picture: "cityfog",
      ratio: "16:9",
      camera: "Панорама",
      prompt: "Утренний туман над небоскрёбами, рассвет, медленная панорама слева направо",
    },
  ],
  face: [
    { title: "Водитель фургона, 60-е", picture: "van", ratio: "4:5" },
    { title: "Открытка с Санторини", picture: "santorini", ratio: "4:5" },
    { title: "Пассажир трамвая", picture: "tramday", ratio: "9:16" },
    { title: "Закат на пирсе", picture: "pier", ratio: "4:5" },
    { title: "Под северным сиянием", picture: "aurorasnow", ratio: "4:5" },
    { title: "На вершине у озера", picture: "summit", ratio: "4:5" },
    { title: "Ночной город", picture: "skyline", ratio: "9:16" },
  ],
  series: [
    { title: "Курьер-супергерой", picture: "pizza", series: "courier" },
    { title: "Кот против пылесоса", picture: "catvac", series: "cat" },
    { title: "Бабушка-блогер", picture: "pie", series: "blog" },
    { title: "Фургон к морю", picture: "van", series: "van" },
    { title: "Доставка по крышам", picture: "rooftops", series: "roofs" },
    { title: "Последний заказ года", picture: "newyear", series: "night" },
  ],
};
