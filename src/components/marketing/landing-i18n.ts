"use client";

import { useLanguage, type Lang } from "@/components/providers/language-provider";
import { toNewUzbekDeep } from "@/lib/uzbek-new-alphabet";

/**
 * Landing / marketing copy in all four interface languages.
 * The active language comes from LanguageProvider, so the navbar switcher
 * changes every section of the landing, pricing and footer at once.
 */
const uz = {
  hero: {
    eyebrow: "Akademik hujjatlar uchun sun’iy intellekt",
    titleA: "Kurs ishidan diplomgacha",
    titleB: "daqiqalarda.",
    lead: "DocNova OTM talablariga mos kurs ishi, diplom (BMI), referat va taqdimotlarni titul varag‘i, mundarija, boblar va adabiyotlar ro‘yxati bilan tayyorlaydi. Siz faqat mavzuni yozasiz.",
    primary: "Bepul boshlash",
    secondary: "Qanday ishlaydi",
    aiChat: "AI Chat’dan so‘rash",
    newBadge: "Yangi",
    bullets: ["Word va PDF formatida", "Antiplagiat tekshiruvi", "Telegram bot orqali ham"],
    writing: "Yozilmoqda",
    steps: ["Titul va mundarija", "Kirish", "I bob", "II bob"],
  },
  figures: [
    { value: "50 000+", label: "foydalanuvchi tanlovi" },
    { value: "15+", label: "manbali adabiyotlar ro‘yxati" },
    { value: "≈2 daq.", label: "referat tayyorlanish vaqti" },
    { value: "4 til", label: "o‘zbek, rus, ingliz, turk" },
  ],
  services: {
    label: "Imkoniyatlar",
    titleA: "Bir platformada",
    titleEm: "butun",
    titleB: "o‘quv yili.",
    lead: "Kurs ishidan himoya slaydlarigacha — har bir bo‘lim OTM talablari asosida qurilgan. Bo‘limni tanlang yoki mavzular yozilgan rasmni yuklang.",
    image: "Rasm tashlash",
    tabStudents: "Talabalar uchun (8 ta bo‘lim)",
    tabServices: "Asosiy xizmatlar (9 ta bo‘lim)",
    modules: {
      coursework: {
        title: "Kurs ishi",
        description:
          "Titul varag‘i, avtomatik mundarija, kirish, uch bob, xulosa va OTM talablariga mos adabiyotlar ro‘yxati bilan to‘liq akademik ish.",
        meta: "15 · 19 · 25 · 30 bet — Word va PDF",
        badge: "Eng ko‘p tanlanadi",
        cta: "Kurs ishini boshlash",
        points: ["Titul va mundarija", "3 bob + xulosa", "15+ adabiyot", "Antiplagiat hisoboti"],
      },
      "diplom-bmi": {
        title: "Diplom ishi va BMI",
        description:
          "Dolzarblik, obyekt va predmet, metodologiya hamda amaliy tahlil bilan to‘liq ilmiy apparat.",
        meta: "40–80 bet — ilmiy yangilik va reja",
        badge: "Ilmiy daraja",
        cta: "BMI tuzish",
      },
      referat: {
        title: "Mustaqil ish va referat",
        description:
          "Fan bo‘yicha mustaqil topshiriq, referat va ilmiy tezislar — taxminan ikki daqiqada.",
        meta: "3–15 bet — Word (.docx)",
        cta: "Referat tayyorlash",
      },
      "amaliy-ish": {
        title: "Amaliy ish va masalalar",
        description:
          "Statistika, ekonometrika va aniq fanlardan bosqichma-bosqich yechim, jadval, diagramma va Excel formulalari.",
        meta: "1–4 masala — jadval, grafik, Excel",
        cta: "Amaliy ish tayyorlash",
      },
      presentation: {
        title: "Prezentatsiya",
        description:
          "Himoya uchun slaydlar: har bir slaydga tezislar va komissiya oldida so‘zlash uchun ma’ruzachi matni.",
        meta: "8–100 slayd — PPTX va PDF",
        cta: "Slaydlar yaratish",
      },
      "exam-prep": {
        title: "Imtihonga tayyorgarlik",
        description:
          "Bilet savollariga yechimlar, variantli testlar va tushuntirishlar bilan sessiyaga tayyorlaning.",
        meta: "Biletlar · testlar · konspekt",
        cta: "Tayyorlanishni boshlash",
      },
      "mock-test": {
        title: "Mock test",
        description:
          "Ingliz, rus yoki turk tilida test topshiring va AI orqali Band / CEFR darajangiz hisobotini oling.",
        meta: "IELTS · TRKI · TÖMER",
        cta: "Tilni tanlash",
      },
      "ai-chat": {
        title: "AI Chat",
        description:
          "O‘qish va akademik yozuv bo‘yicha savollaringizga darhol javob: mavzuni sodda tushuntiradi, reja tuzadi, matnni ilmiy uslubga keltiradi va suhbatni eslab qoladi.",
        meta: "Savol-javob — 24/7",
        badge: "Yangi",
        cta: "Chatni ochish",
        points: [
          "Mavzuni tushuntirish",
          "Reja va kirish",
          "Matnni tahrirlash",
          "Suhbatni eslab qoladi",
        ],
      },
    } as Record<
      string,
      {
        title: string;
        description: string;
        meta: string;
        badge?: string;
        cta: string;
        points?: string[];
      }
    >,
    token: {
      label: "Balans",
      titleA: "3 ta token —",
      titleEm: "bepul.",
      body: "Bitta kurs ishi, referat, BMI yoki amaliy ish — bitta token. Kerakli miqdorni 1 tadan 500 tagacha xarid qiling.",
      cta: "Token sotib olish",
    },
    toolsTitle: "Tezkor asboblar",
    toolsAll: "Barcha asboblar",
    tools: [
      "PDF birlashtirish",
      "PDF siqish",
      "PDF dan Word ga",
      "So‘z hisoblagich",
      "QR generator",
      "Parol generator",
    ],
    core: [
      {
        title: "AI rezyume (CV) yaratuvchi",
        description: "Zamonaviy shablonlar, qulay muharrir va bir bosishda PDF yoki Word eksport.",
        meta: "20+ dizayn",
      },
      {
        title: "Karyera va suhbat maslahatchisi",
        description: "Rezyumeni kuchaytirish va suhbatdan o‘tish bo‘yicha doimiy AI maslahatchi.",
        meta: "24/7",
      },
      {
        title: "Xorijiy tillar va mock test",
        description: "IELTS / CEFR darajasini aniqlash va suhbatlarga jonli tayyorgarlik.",
        meta: "3 til",
      },
      {
        title: "AI yozuvchi va muharrir",
        description: "Rezyume, motivatsion xat va ilmiy ishlar uchun toza, ta’sirli matn.",
        meta: "3× tezroq",
      },
      {
        title: "ATS tizimlariga moslashtirish",
        description: "Kompaniyalarning HR filtrlaridan o‘tadigan xalqaro formatlash.",
        meta: "HR standart",
      },
      {
        title: "Bir bosishda eksport",
        description: "Yuqori sifatli PDF yoki tahrirlanadigan Word (.docx) — bir necha soniyada.",
        meta: "PDF · DOCX",
      },
      {
        title: "Jonli ko‘rinish",
        description: "Har bir o‘zgarishni tayyor hujjat ko‘rinishida darhol kuzating.",
        meta: "Real vaqt",
      },
      {
        title: "Professional shablonlar",
        description: "Barcha sohalar uchun xalqaro darajadagi andozalar to‘plami.",
        meta: "20+ shablon",
      },
      {
        title: "Versiyalar tarixi",
        description:
          "CV nusxalarini nom berib saqlang, solishtiring va eskisini bir bosishda qaytaring.",
        meta: "CV nusxalari",
      },
    ],
  },
  process: {
    label: "Jarayon",
    titleA: "Uch qadam.",
    titleEm: "Ortiqcha hech narsa.",
    lead: "Shablon to‘ldirish, formatlash va manbalarni tartiblash bilan vaqt yo‘qotmang — bularni DocNova o‘z zimmasiga oladi.",
    steps: [
      {
        title: "Mavzuni yozing",
        body: "Fan, mavzu va hajmni kiriting — yoki o‘qituvchi bergan mavzular ro‘yxatini rasmga olib yuklang.",
        detail: "Mavzu · fan · bet soni",
      },
      {
        title: "Rejani tasdiqlang",
        body: "DocNova boblar va bo‘limlardan iborat reja tuzadi. Xohlasangiz o‘zgartiring, so‘ng yozishni boshlang.",
        detail: "Kirish · 3 bob · xulosa",
      },
      {
        title: "Tayyor hujjatni oling",
        body: "Titul, mundarija va adabiyotlar bilan rasmiylashtirilgan ishni Word yoki PDF formatida yuklab oling.",
        detail: "DOCX · PDF · PPTX",
      },
    ],
  },
  standards: {
    label: "Sifat",
    titleA: "Akademik talablar —",
    titleEm: "standart sifatida.",
    lead: "Har bir hujjat O‘zbekiston OTMlarining amaldagi rasmiylashtirish qoidalari asosida tayyorlanadi. Formatlashni qayta tekshirishingiz shart emas.",
    sheet: "Rasmiylashtirish varaqasi",
    spec: [
      ["Shrift", "Times New Roman, 14 pt"],
      ["Qator oralig‘i", "1,5 interval"],
      ["Hoshiyalar", "chap 25 · o‘ng, yuqori, past 20 mm"],
      ["Tuzilma", "Titul · mundarija · kirish · boblar · xulosa"],
      ["Manbalar", "15+ manbadan iborat ro‘yxat"],
      ["Formatlar", "DOCX · PDF · PPTX"],
    ],
    caption: "OTM talablariga muvofiq",
    assurances: [
      {
        title: "Antiplagiat va AI detektor",
        body: "Topshirishdan oldin matnning o‘ziga xosligini tekshiring va sertifikat oling.",
      },
      {
        title: "Maxfiylik",
        body: "Hujjatlaringiz shaxsiy kabinetingizda saqlanadi va faqat sizga ko‘rinadi.",
      },
      {
        title: "Uzcard, Humo va Visa bilan to‘lov",
        body: "Mahalliy to‘lov tizimlari orqali xavfsiz va tezkor hisob-kitob.",
      },
      {
        title: "Telegram bot",
        body: "Telefoningizdan ham ishlang: @DocNovaAI_bot orqali barcha bo‘limlar.",
      },
    ],
  },
  faq: {
    label: "Savollar",
    title: "Ko‘p beriladigan savollar",
    helpA: "Javob topmadingizmi?",
    helpLink: "Yordam markaziga",
    helpB: "yozing.",
    items: [
      {
        q: "DocNova nima va u qanday ishlaydi?",
        a: "DocNova — talabalar, tadqiqotchilar va mutaxassislar uchun sun’iy intellekt platformasi. Siz mavzu va talablaringizni kiritasiz, tizim esa OTM standartlariga mos, mundarija, boblar va xulosasi bilan tayyor Word hujjatini bir necha daqiqada yaratib beradi.",
      },
      {
        q: "Kurs ishi va referatlar qanchalik aniq tayyorlanadi?",
        a: "DocNova O‘zbekiston OTMlarining amaldagi standartlarini inobatga oladi. Kirish, asosiy qism, amaliy tahlillar, xulosa hamda 15 dan ortiq manbadan iborat adabiyotlar ro‘yxati avtomatik shakllantiriladi.",
      },
      {
        q: "Hujjatni yaratgandan so‘ng tahrirlash mumkinmi?",
        a: "Ha. Tayyor hujjatni Word formatida yuklab olib, Microsoft Word yoki Google Docs’da xohlagancha o‘zgartirishingiz mumkin.",
      },
      {
        q: "Telegram bot orqali ham ishlatsa bo‘ladimi?",
        a: "Ha. DocNova rasmiy Telegram boti (@DocNovaAI_bot) orqali telefoningizdan kurs ishi, referat va taqdimotlarni yaratib olishingiz mumkin.",
      },
    ],
  },
  cta: {
    eyebrow: "Boshlash uchun 3 ta bepul token",
    titleA: "Keyingi ishingiz —",
    titleEm: "bugun tayyor.",
    lead: "Ro‘yxatdan o‘ting va birinchi hujjatingizni bir necha daqiqada oling.",
    primary: "Bepul ro‘yxatdan o‘tish",
    secondary: "Tariflarni ko‘rish",
  },
  footer: {
    tagline: "Talabalar va tadqiqotchilar uchun akademik hujjatlar platformasi.",
    cols: ["Talabalar uchun", "Asboblar", "DocNova"],
    links: {
      students: ["Kurs ishi", "Diplom ishi va BMI", "Referat", "Prezentatsiya", "Mock test"],
      tools: [
        "PDF birlashtirish",
        "PDF siqish",
        "PDF dan Word ga",
        "Rezyume (CV)",
        "Barcha asboblar",
      ],
      company: ["Narxlar", "Yordam markazi", "Do‘stlarni taklif qilish", "Maxfiylik siyosati"],
    },
    rights: "Barcha huquqlar himoyalangan.",
  },
  greeting: {
    title: "Yangi yilda yangi omadlar tilaymiz!",
    body: "DocNova’ga xush kelibsiz. O‘qishingizda va barcha ishlaringizda omad yor bo‘lsin!",
    button: "Rahmat, boshladik",
  },
  pricing: {
    monthly: "Oylik",
    yearly: "Yillik",
    perMonth: "/ oy",
    perYear: "/ yil",
    currency: "so‘m",
    forever: "Umrbod bepul",
    promoBadge: "Yangi yil aksiyasi",
    promoTitle: "Birinchi xaridga 50% chegirma",
    promoNext: "Chegirma birinchi to‘lov uchun, keyin",
    promoEndsIn: "Yarim narx tugashiga qoldi",
    days: "kun",
    hours: "soat",
    minutes: "daqiqa",
    seconds: "soniya",
    promoTokens: "Tokenlarga chegirma yo‘q.",
    priceChanged: "Narx yangilandi. Yangi narxni ko‘rib, qayta bosing.",
    billedMonthly: "Har oy to‘lanadi",
    yearlyPro: "Oyiga 31 100 so‘mdan",
    yearlyPremium: "Oyiga 55 100 so‘mdan",
    recommended: "Tavsiya etiladi",
    full: "To‘liq imkoniyat",
    period: "To‘lov davri",
    secureTitle: "Ishonchli va xavfsiz to‘lov",
    secureBody: "To‘lovlar mahalliy to‘lov tizimlari orqali amalga oshiriladi.",
    title: "O‘zingizga mos tarifni tanlang",
    subtitle: "Bepul boshlang. Kerak bo‘lganda istalgan vaqt yuqoriroq tarifga o‘ting.",
    mostPopular: "Eng ko‘p tanlanadi",
    startFree: "Bepul boshlash",
    choosePro: "Pro’ni tanlash",
    choosePremium: "Premium’ni tanlash",
    perWork: "1 ta ish ≈",
    noCard: "karta kerak emas",
    everyMonth: "Har oy",
    trustInstant: "Darhol yoqiladi",
    trustInstantBody: "to‘lovdan so‘ng",
    trustCard: "Karta ma’lumotlari",
    trustCardBody: "saytda saqlanmaydi",
    limits: [
      "Akademik ish",
      "Prezentatsiya",
      "Mock test",
      "Matnni qayta yozish",
      "AI chat xabari",
      "Rezyume ATS tekshiruvi",
    ],
    once: "bir marta",
    art: {
      essay: "Referat",
      coursework: "Kurs ishi",
      test: "Mock test",
      thesis: ["Diplom", "ishi"],
    },
    daysLeft: "{n} kun qoldi",
    free: [
      "3 ta bepul token — kurs ishi, referat, BMI yoki amaliy ish",
      "Oyiga 3 ta prezentatsiya",
      "Oyiga 2 ta mock test",
      "Oyiga 10 marta matnni qayta yozish",
      "Oyiga 20 ta AI chat xabari",
      "Oyiga 3 marta rezyumeni ATS tekshiruvi",
    ],
    pro: [
      "Oyiga 30 ta akademik ish — kurs ishi, referat, BMI, amaliy ish",
      "Oyiga 30 ta prezentatsiya",
      "Oyiga 10 ta mock test",
      "Oyiga 50 marta matnni qayta yozish",
      "Oyiga 200 ta AI chat xabari",
      "Oyiga 10 marta rezyumeni ATS tekshiruvi",
      "Akademik ish limiti tugasa — sotib olingan tokenlar bilan davom eting",
    ],
    premium: [
      "Oyiga 100 ta akademik ish — kurs ishi, referat, BMI, amaliy ish",
      "Oyiga 100 ta prezentatsiya",
      "Oyiga 30 ta mock test",
      "Oyiga 150 marta matnni qayta yozish",
      "Oyiga 500 ta AI chat xabari",
      "Oyiga 30 marta rezyumeni ATS tekshiruvi",
      "Akademik ish limiti tugasa — sotib olingan tokenlar bilan davom eting",
    ],
  },
};

type LandingCopy = typeof uz;

const ru: LandingCopy = {
  hero: {
    eyebrow: "Искусственный интеллект для академических работ",
    titleA: "От курсовой до диплома",
    titleB: "за минуты.",
    lead: "DocNova готовит курсовые, дипломные (ВКР), рефераты и презентации по требованиям вузов — с титульным листом, оглавлением, главами и списком литературы. Вам нужно только указать тему.",
    primary: "Начать бесплатно",
    secondary: "Как это работает",
    aiChat: "Спросить AI Чат",
    newBadge: "Новое",
    bullets: ["В форматах Word и PDF", "Проверка на антиплагиат", "Также через Telegram-бот"],
    writing: "Пишется",
    steps: ["Титул и оглавление", "Введение", "Глава I", "Глава II"],
  },
  figures: [
    { value: "50 000+", label: "пользователей выбрали нас" },
    { value: "15+", label: "источников в списке литературы" },
    { value: "≈2 мин", label: "на подготовку реферата" },
    { value: "4 языка", label: "узбекский, русский, английский, турецкий" },
  ],
  services: {
    label: "Возможности",
    titleA: "На одной платформе —",
    titleEm: "весь",
    titleB: "учебный год.",
    lead: "От курсовой до слайдов для защиты — каждый раздел построен по требованиям вузов. Выберите раздел или загрузите фото со списком тем.",
    image: "Загрузить фото",
    tabStudents: "Студентам (8 разделов)",
    tabServices: "Основные сервисы (9 разделов)",
    modules: {
      coursework: {
        title: "Курсовая работа",
        description:
          "Полная академическая работа: титульный лист, автоматическое оглавление, введение, три главы, заключение и список литературы по требованиям вуза.",
        meta: "15 · 19 · 25 · 30 стр. — Word и PDF",
        badge: "Выбирают чаще всего",
        cta: "Начать курсовую",
        points: [
          "Титул и оглавление",
          "3 главы + заключение",
          "15+ источников",
          "Отчёт антиплагиата",
        ],
      },
      "diplom-bmi": {
        title: "Дипломная работа (ВКР)",
        description:
          "Полный научный аппарат: актуальность, объект и предмет, методология и практический анализ.",
        meta: "40–80 стр. — научная новизна и план",
        badge: "Учёная степень",
        cta: "Составить ВКР",
      },
      referat: {
        title: "Самостоятельная работа и реферат",
        description:
          "Самостоятельные задания, рефераты и научные тезисы по предмету — примерно за две минуты.",
        meta: "3–15 стр. — Word (.docx)",
        cta: "Подготовить реферат",
      },
      "amaliy-ish": {
        title: "Практическая работа и задачи",
        description:
          "Пошаговые решения по статистике, эконометрике и точным наукам с таблицами, диаграммами и формулами Excel.",
        meta: "1–4 задачи — таблицы, графики, Excel",
        cta: "Подготовить работу",
      },
      presentation: {
        title: "Презентация",
        description:
          "Слайды для защиты: тезисы на каждый слайд и текст доклада для выступления перед комиссией.",
        meta: "8–100 слайдов — PPTX и PDF",
        cta: "Создать слайды",
      },
      "exam-prep": {
        title: "Подготовка к экзамену",
        description: "Готовьтесь к сессии с решениями билетов, вариантами тестов и объяснениями.",
        meta: "Билеты · тесты · конспект",
        cta: "Начать подготовку",
      },
      "mock-test": {
        title: "Пробный тест",
        description:
          "Пройдите тест на английском, русском или турецком и получите отчёт ИИ об уровне Band / CEFR.",
        meta: "IELTS · ТРКИ · TÖMER",
        cta: "Выбрать язык",
      },
      "ai-chat": {
        title: "AI Чат",
        description:
          "Мгновенные ответы на вопросы по учёбе и академическому письму: просто объясняет тему, составляет план, приводит текст к научному стилю и помнит разговор.",
        meta: "Вопрос-ответ — 24/7",
        badge: "Новое",
        cta: "Открыть чат",
        points: ["Объяснение темы", "План и введение", "Редактура текста", "Помнит разговор"],
      },
    },
    token: {
      label: "Баланс",
      titleA: "3 токена —",
      titleEm: "бесплатно.",
      body: "Одна курсовая, реферат, ВКР или практическая работа — один токен. Покупайте от 1 до 500 токенов.",
      cta: "Купить токены",
    },
    toolsTitle: "Быстрые инструменты",
    toolsAll: "Все инструменты",
    tools: [
      "Объединить PDF",
      "Сжать PDF",
      "PDF в Word",
      "Счётчик слов",
      "QR-генератор",
      "Генератор паролей",
    ],
    core: [
      {
        title: "ИИ-конструктор резюме (CV)",
        description: "Современные шаблоны, удобный редактор и экспорт в PDF или Word в один клик.",
        meta: "20+ дизайнов",
      },
      {
        title: "Карьерный консультант",
        description: "ИИ-консультант 24/7: как усилить резюме и пройти собеседование.",
        meta: "24/7",
      },
      {
        title: "Иностранные языки и пробный тест",
        description: "Определение уровня IELTS / CEFR и живая подготовка к собеседованиям.",
        meta: "3 языка",
      },
      {
        title: "ИИ-автор и редактор",
        description: "Чистый и убедительный текст для резюме, мотивационных писем и научных работ.",
        meta: "в 3× быстрее",
      },
      {
        title: "Адаптация под ATS",
        description: "Международное форматирование, которое проходит HR-фильтры компаний.",
        meta: "HR-стандарт",
      },
      {
        title: "Экспорт в один клик",
        description: "Качественный PDF или редактируемый Word (.docx) за несколько секунд.",
        meta: "PDF · DOCX",
      },
      {
        title: "Живой просмотр",
        description: "Каждое изменение сразу видно в готовом документе.",
        meta: "В реальном времени",
      },
      {
        title: "Профессиональные шаблоны",
        description: "Коллекция шаблонов международного уровня для всех сфер.",
        meta: "20+ шаблонов",
      },
      {
        title: "История версий",
        description:
          "Сохраняйте копии резюме под своими названиями, сравнивайте и возвращайте старую одним нажатием.",
        meta: "Копии резюме",
      },
    ],
  },
  process: {
    label: "Процесс",
    titleA: "Три шага.",
    titleEm: "Ничего лишнего.",
    lead: "Не тратьте время на шаблоны, форматирование и оформление источников — DocNova берёт это на себя.",
    steps: [
      {
        title: "Укажите тему",
        body: "Введите предмет, тему и объём — или сфотографируйте список тем от преподавателя.",
        detail: "Тема · предмет · страницы",
      },
      {
        title: "Утвердите план",
        body: "DocNova составит план из глав и разделов. При желании измените его и запустите написание.",
        detail: "Введение · 3 главы · заключение",
      },
      {
        title: "Получите готовую работу",
        body: "Скачайте оформленную работу с титулом, оглавлением и литературой в Word или PDF.",
        detail: "DOCX · PDF · PPTX",
      },
    ],
  },
  standards: {
    label: "Качество",
    titleA: "Академические требования —",
    titleEm: "как стандарт.",
    lead: "Каждый документ оформляется по действующим правилам вузов Узбекистана. Перепроверять форматирование не нужно.",
    sheet: "Лист оформления",
    spec: [
      ["Шрифт", "Times New Roman, 14 pt"],
      ["Интервал", "1,5"],
      ["Поля", "левое 25 · правое, верхнее, нижнее 20 мм"],
      ["Структура", "Титул · оглавление · введение · главы · заключение"],
      ["Источники", "Список из 15+ источников"],
      ["Форматы", "DOCX · PDF · PPTX"],
    ],
    caption: "По требованиям вузов",
    assurances: [
      {
        title: "Антиплагиат и ИИ-детектор",
        body: "Проверьте уникальность текста перед сдачей и получите сертификат.",
      },
      {
        title: "Конфиденциальность",
        body: "Документы хранятся в вашем личном кабинете и видны только вам.",
      },
      {
        title: "Оплата картами Uzcard, Humo и Visa",
        body: "Безопасные и быстрые расчёты через местные платёжные системы.",
      },
      {
        title: "Telegram-бот",
        body: "Работайте с телефона: все разделы доступны через @DocNovaAI_bot.",
      },
    ],
  },
  faq: {
    label: "Вопросы",
    title: "Частые вопросы",
    helpA: "Не нашли ответ?",
    helpLink: "Напишите в центр поддержки",
    helpB: ".",
    items: [
      {
        q: "Что такое DocNova и как он работает?",
        a: "DocNova — платформа искусственного интеллекта для студентов, исследователей и специалистов. Вы указываете тему и требования, а система за несколько минут создаёт готовый документ Word по стандартам вузов — с оглавлением, главами и заключением.",
      },
      {
        q: "Насколько точно готовятся курсовые и рефераты?",
        a: "DocNova учитывает действующие стандарты вузов Узбекистана. Введение, основная часть, практический анализ, заключение и список из 15+ источников формируются автоматически.",
      },
      {
        q: "Можно ли редактировать документ после создания?",
        a: "Да. Скачайте готовый документ в формате Word и редактируйте его в Microsoft Word или Google Docs.",
      },
      {
        q: "Можно ли пользоваться через Telegram-бот?",
        a: "Да. Через официальный бот DocNova (@DocNovaAI_bot) можно создавать курсовые, рефераты и презентации прямо с телефона.",
      },
    ],
  },
  cta: {
    eyebrow: "3 бесплатных токена для старта",
    titleA: "Ваша следующая работа —",
    titleEm: "готова уже сегодня.",
    lead: "Зарегистрируйтесь и получите первый документ за несколько минут.",
    primary: "Зарегистрироваться бесплатно",
    secondary: "Посмотреть тарифы",
  },
  footer: {
    tagline: "Платформа академических документов для студентов и исследователей.",
    cols: ["Студентам", "Инструменты", "DocNova"],
    links: {
      students: [
        "Курсовая работа",
        "Дипломная работа (ВКР)",
        "Реферат",
        "Презентация",
        "Пробный тест",
      ],
      tools: ["Объединить PDF", "Сжать PDF", "PDF в Word", "Резюме (CV)", "Все инструменты"],
      company: ["Тарифы", "Центр поддержки", "Пригласить друзей", "Политика конфиденциальности"],
    },
    rights: "Все права защищены.",
  },
  greeting: {
    title: "Желаем новых удач в новом году!",
    body: "Добро пожаловать в DocNova. Пусть удача сопутствует вам в учёбе и во всех делах!",
    button: "Спасибо, начнём",
  },
  pricing: {
    monthly: "Помесячно",
    yearly: "Ежегодно",
    perMonth: "/ мес",
    perYear: "/ год",
    currency: "сум",
    forever: "Бесплатно навсегда",
    promoBadge: "Новогодняя акция",
    promoTitle: "Скидка 50% на первую покупку",
    promoNext: "Скидка на первый платёж, далее",
    promoEndsIn: "До конца скидки осталось",
    days: "дн.",
    hours: "ч",
    minutes: "мин",
    seconds: "сек",
    promoTokens: "На токены скидка не действует.",
    priceChanged: "Цена обновилась. Проверьте новую цену и нажмите ещё раз.",
    billedMonthly: "Оплата ежемесячно",
    yearlyPro: "31 100 сум в месяц",
    yearlyPremium: "55 100 сум в месяц",
    recommended: "Рекомендуем",
    full: "Все возможности",
    period: "Период оплаты",
    secureTitle: "Надёжная и безопасная оплата",
    secureBody: "Платежи проходят через местные платёжные системы.",
    title: "Выберите подходящий тариф",
    subtitle: "Начните бесплатно и переходите на старший тариф, когда понадобится.",
    mostPopular: "Выбирают чаще всего",
    startFree: "Начать бесплатно",
    choosePro: "Выбрать Pro",
    choosePremium: "Выбрать Premium",
    perWork: "1 работа ≈",
    noCard: "карта не нужна",
    everyMonth: "Каждый месяц",
    trustInstant: "Включается сразу",
    trustInstantBody: "после оплаты",
    trustCard: "Данные карты",
    trustCardBody: "не хранятся на сайте",
    limits: [
      "Академические работы",
      "Презентации",
      "Пробные тесты",
      "Переписывание текста",
      "Сообщения в AI-чате",
      "ATS-проверка резюме",
    ],
    once: "один раз",
    art: {
      essay: "Реферат",
      coursework: "Курсовая",
      test: "Тест",
      thesis: ["Диплом"],
    },
    daysLeft: "Осталось {n} дн.",
    free: [
      "3 бесплатных токена — курсовая, реферат, ВКР или практическая работа",
      "3 презентации в месяц",
      "2 mock-теста в месяц",
      "10 переписываний текста в месяц",
      "20 сообщений ИИ-чата в месяц",
      "3 ATS-проверки резюме в месяц",
    ],
    pro: [
      "30 академических работ в месяц — курсовые, рефераты, ВКР, практические",
      "30 презентаций в месяц",
      "10 mock-тестов в месяц",
      "50 переписываний текста в месяц",
      "200 сообщений ИИ-чата в месяц",
      "10 ATS-проверок резюме в месяц",
      "Когда лимит академических работ закончится — продолжайте с купленными токенами",
    ],
    premium: [
      "100 академических работ в месяц — курсовые, рефераты, ВКР, практические",
      "100 презентаций в месяц",
      "30 mock-тестов в месяц",
      "150 переписываний текста в месяц",
      "500 сообщений ИИ-чата в месяц",
      "30 ATS-проверок резюме в месяц",
      "Когда лимит академических работ закончится — продолжайте с купленными токенами",
    ],
  },
};

const en: LandingCopy = {
  hero: {
    eyebrow: "AI for academic documents",
    titleA: "From coursework to thesis",
    titleB: "in minutes.",
    lead: "DocNova writes coursework, theses, essays and presentations to university standards — with a title page, table of contents, chapters and references. All you do is enter the topic.",
    primary: "Start for free",
    secondary: "How it works",
    aiChat: "Ask AI Chat",
    newBadge: "New",
    bullets: ["Word and PDF formats", "Plagiarism check", "Also via Telegram bot"],
    writing: "Writing",
    steps: ["Title page and contents", "Introduction", "Chapter I", "Chapter II"],
  },
  figures: [
    { value: "50,000+", label: "users chose DocNova" },
    { value: "15+", label: "sources in every reference list" },
    { value: "≈2 min", label: "to prepare an essay" },
    { value: "4 languages", label: "Uzbek, Russian, English, Turkish" },
  ],
  services: {
    label: "Features",
    titleA: "One platform for",
    titleEm: "the whole",
    titleB: "academic year.",
    lead: "From coursework to defence slides — every section follows university requirements. Pick a section or upload a photo of your topic list.",
    image: "Upload a photo",
    tabStudents: "For students (8 sections)",
    tabServices: "Core services (9 sections)",
    modules: {
      coursework: {
        title: "Coursework",
        description:
          "A complete academic paper: title page, automatic contents, introduction, three chapters, conclusion and a reference list that meets university rules.",
        meta: "15 · 19 · 25 · 30 pages — Word and PDF",
        badge: "Most popular",
        cta: "Start coursework",
        points: [
          "Title page and contents",
          "3 chapters + conclusion",
          "15+ references",
          "Plagiarism report",
        ],
      },
      "diplom-bmi": {
        title: "Thesis and dissertation",
        description:
          "A full research framework: relevance, object and subject, methodology and applied analysis.",
        meta: "40–80 pages — novelty and outline",
        badge: "Degree level",
        cta: "Build a thesis",
      },
      referat: {
        title: "Essays and independent work",
        description:
          "Independent assignments, essays and research abstracts for any subject — in about two minutes.",
        meta: "3–15 pages — Word (.docx)",
        cta: "Write an essay",
      },
      "amaliy-ish": {
        title: "Practical work and problems",
        description:
          "Step-by-step solutions in statistics, econometrics and the sciences, with tables, charts and Excel formulas.",
        meta: "1–4 problems — tables, charts, Excel",
        cta: "Prepare practical work",
      },
      presentation: {
        title: "Presentation",
        description:
          "Defence slides with key points on every slide and a speaker script for presenting to the committee.",
        meta: "8–100 slides — PPTX and PDF",
        cta: "Create slides",
      },
      "exam-prep": {
        title: "Exam preparation",
        description:
          "Get ready for exams with worked answers to exam questions, practice tests and explanations.",
        meta: "Questions · tests · notes",
        cta: "Start preparing",
      },
      "mock-test": {
        title: "Mock test",
        description:
          "Take a test in English, Russian or Turkish and get an AI report of your Band / CEFR level.",
        meta: "IELTS · TRKI · TÖMER",
        cta: "Choose a language",
      },
      "ai-chat": {
        title: "AI Chat",
        description:
          "Instant answers to your study and academic writing questions: explains topics simply, drafts outlines, polishes your text into academic style and remembers the conversation.",
        meta: "Questions & answers — 24/7",
        badge: "New",
        cta: "Open the chat",
        points: [
          "Explains topics",
          "Outlines & introductions",
          "Edits your text",
          "Remembers the conversation",
        ],
      },
    },
    token: {
      label: "Balance",
      titleA: "3 tokens —",
      titleEm: "free.",
      body: "One coursework, essay, thesis or practical work costs one token. Buy anywhere from 1 to 500.",
      cta: "Buy tokens",
    },
    toolsTitle: "Quick tools",
    toolsAll: "All tools",
    tools: [
      "Merge PDF",
      "Compress PDF",
      "PDF to Word",
      "Word counter",
      "QR generator",
      "Password generator",
    ],
    core: [
      {
        title: "AI resume (CV) builder",
        description: "Modern templates, an easy editor and one-click export to PDF or Word.",
        meta: "20+ designs",
      },
      {
        title: "Career and interview advisor",
        description: "An always-on AI advisor to strengthen your resume and pass interviews.",
        meta: "24/7",
      },
      {
        title: "Languages and mock tests",
        description: "Find your IELTS / CEFR level and practise for interviews live.",
        meta: "3 languages",
      },
      {
        title: "AI writer and editor",
        description: "Clean, persuasive text for resumes, cover letters and research.",
        meta: "3× faster",
      },
      {
        title: "ATS optimisation",
        description: "International formatting that gets through company HR filters.",
        meta: "HR standard",
      },
      {
        title: "One-click export",
        description: "High-quality PDF or editable Word (.docx) in seconds.",
        meta: "PDF · DOCX",
      },
      {
        title: "Live preview",
        description: "See every change in the finished document instantly.",
        meta: "Real time",
      },
      {
        title: "Professional templates",
        description: "A collection of international-grade templates for every field.",
        meta: "20+ templates",
      },
      {
        title: "Version history",
        description:
          "Save named copies of your CV, compare them and bring an old one back in one click.",
        meta: "CV copies",
      },
    ],
  },
  process: {
    label: "Process",
    titleA: "Three steps.",
    titleEm: "Nothing extra.",
    lead: "Don’t lose time filling templates, formatting and ordering sources — DocNova takes care of it.",
    steps: [
      {
        title: "Enter your topic",
        body: "Add the subject, topic and length — or snap a photo of the topic list from your teacher.",
        detail: "Topic · subject · pages",
      },
      {
        title: "Approve the outline",
        body: "DocNova drafts an outline of chapters and sections. Adjust it if you like, then start writing.",
        detail: "Introduction · 3 chapters · conclusion",
      },
      {
        title: "Get the finished paper",
        body: "Download a properly formatted paper with title page, contents and references in Word or PDF.",
        detail: "DOCX · PDF · PPTX",
      },
    ],
  },
  standards: {
    label: "Quality",
    titleA: "Academic requirements —",
    titleEm: "as standard.",
    lead: "Every document follows the current formatting rules of Uzbek universities. No need to re-check the layout.",
    sheet: "Formatting sheet",
    spec: [
      ["Font", "Times New Roman, 14 pt"],
      ["Line spacing", "1.5"],
      ["Margins", "left 25 · right, top, bottom 20 mm"],
      ["Structure", "Title · contents · introduction · chapters · conclusion"],
      ["Sources", "A list of 15+ sources"],
      ["Formats", "DOCX · PDF · PPTX"],
    ],
    caption: "Meets university requirements",
    assurances: [
      {
        title: "Plagiarism and AI detector",
        body: "Check originality before you submit and get a certificate.",
      },
      {
        title: "Privacy",
        body: "Your documents stay in your personal account and are visible only to you.",
      },
      {
        title: "Pay with Uzcard, Humo and Visa",
        body: "Fast, secure payments through local payment systems.",
      },
      {
        title: "Telegram bot",
        body: "Work from your phone: every section is available via @DocNovaAI_bot.",
      },
    ],
  },
  faq: {
    label: "Questions",
    title: "Frequently asked questions",
    helpA: "Didn’t find an answer?",
    helpLink: "Write to the help centre",
    helpB: ".",
    items: [
      {
        q: "What is DocNova and how does it work?",
        a: "DocNova is an AI platform for students, researchers and professionals. You enter a topic and requirements, and in a few minutes it creates a finished Word document that meets university standards, with contents, chapters and a conclusion.",
      },
      {
        q: "How accurate are the coursework and essays?",
        a: "DocNova follows the current standards of Uzbek universities. The introduction, main body, applied analysis, conclusion and a list of 15+ sources are generated automatically.",
      },
      {
        q: "Can I edit the document afterwards?",
        a: "Yes. Download the finished document as Word and edit it freely in Microsoft Word or Google Docs.",
      },
      {
        q: "Can I use it through the Telegram bot?",
        a: "Yes. With the official DocNova bot (@DocNovaAI_bot) you can create coursework, essays and presentations right from your phone.",
      },
    ],
  },
  cta: {
    eyebrow: "3 free tokens to get started",
    titleA: "Your next paper —",
    titleEm: "ready today.",
    lead: "Sign up and get your first document in a few minutes.",
    primary: "Sign up for free",
    secondary: "See pricing",
  },
  footer: {
    tagline: "The academic document platform for students and researchers.",
    cols: ["For students", "Tools", "DocNova"],
    links: {
      students: ["Coursework", "Thesis and dissertation", "Essay", "Presentation", "Mock test"],
      tools: ["Merge PDF", "Compress PDF", "PDF to Word", "Resume (CV)", "All tools"],
      company: ["Pricing", "Help centre", "Invite friends", "Privacy policy"],
    },
    rights: "All rights reserved.",
  },
  greeting: {
    title: "Wishing you new luck in the New Year!",
    body: "Welcome to DocNova. May your studies and everything you do go well!",
    button: "Thanks, let’s start",
  },
  pricing: {
    monthly: "Monthly",
    yearly: "Yearly",
    perMonth: "/ month",
    perYear: "/ year",
    currency: "UZS",
    forever: "Free forever",
    promoBadge: "New Year offer",
    promoTitle: "50% off your first purchase",
    promoNext: "Discount applies to the first payment, then",
    promoEndsIn: "Half price ends in",
    days: "days",
    hours: "hours",
    minutes: "min",
    seconds: "sec",
    promoTokens: "Tokens are not discounted.",
    priceChanged: "The price has changed. Check the new price and try again.",
    billedMonthly: "Billed monthly",
    yearlyPro: "31,100 UZS per month",
    yearlyPremium: "55,100 UZS per month",
    recommended: "Recommended",
    full: "Everything included",
    period: "Billing period",
    secureTitle: "Reliable, secure payment",
    secureBody: "Payments go through local payment systems.",
    title: "Choose the plan that fits you",
    subtitle: "Start free and move to a higher plan whenever you need.",
    mostPopular: "Most popular",
    startFree: "Start for free",
    choosePro: "Choose Pro",
    choosePremium: "Choose Premium",
    perWork: "1 work ≈",
    noCard: "no card needed",
    everyMonth: "Every month",
    trustInstant: "Activates instantly",
    trustInstantBody: "after payment",
    trustCard: "Card details",
    trustCardBody: "are never stored on the site",
    limits: [
      "Academic papers",
      "Presentations",
      "Mock tests",
      "Text rewrites",
      "AI chat messages",
      "ATS resume checks",
    ],
    once: "one time",
    art: { essay: "Essay", coursework: "Coursework", test: "Mock test", thesis: ["Thesis"] },
    daysLeft: "Days left: {n}",
    free: [
      "3 free tokens — coursework, essay, thesis or practical assignment",
      "3 presentations per month",
      "2 mock tests per month",
      "10 text rewrites per month",
      "20 AI chat messages per month",
      "3 ATS resume checks per month",
    ],
    pro: [
      "30 academic papers per month — coursework, essays, thesis, practicals",
      "30 presentations per month",
      "10 mock tests per month",
      "50 text rewrites per month",
      "200 AI chat messages per month",
      "10 ATS resume checks per month",
      "When the academic paper limit runs out, keep going with purchased tokens",
    ],
    premium: [
      "100 academic papers per month — coursework, essays, thesis, practicals",
      "100 presentations per month",
      "30 mock tests per month",
      "150 text rewrites per month",
      "500 AI chat messages per month",
      "30 ATS resume checks per month",
      "When the academic paper limit runs out, keep going with purchased tokens",
    ],
  },
};

const tr: LandingCopy = {
  hero: {
    eyebrow: "Akademik belgeler için yapay zekâ",
    titleA: "Dönem ödevinden teze",
    titleB: "dakikalar içinde.",
    lead: "DocNova; dönem ödevi, tez, rapor ve sunumları üniversite standartlarına uygun olarak kapak sayfası, içindekiler, bölümler ve kaynakçayla hazırlar. Siz yalnızca konuyu yazarsınız.",
    primary: "Ücretsiz başla",
    secondary: "Nasıl çalışır",
    aiChat: "AI Chat’e sor",
    newBadge: "Yeni",
    bullets: ["Word ve PDF formatında", "İntihal kontrolü", "Telegram botuyla da"],
    writing: "Yazılıyor",
    steps: ["Kapak ve içindekiler", "Giriş", "I. bölüm", "II. bölüm"],
  },
  figures: [
    { value: "50.000+", label: "kullanıcının tercihi" },
    { value: "15+", label: "kaynaklı kaynakça" },
    { value: "≈2 dk", label: "rapor hazırlama süresi" },
    { value: "4 dil", label: "Özbekçe, Rusça, İngilizce, Türkçe" },
  ],
  services: {
    label: "Özellikler",
    titleA: "Tek platformda",
    titleEm: "tüm",
    titleB: "eğitim yılı.",
    lead: "Dönem ödevinden savunma slaytlarına kadar her bölüm üniversite gerekliliklerine göre hazırlandı. Bir bölüm seçin ya da konu listesinin fotoğrafını yükleyin.",
    image: "Fotoğraf yükle",
    tabStudents: "Öğrenciler için (8 bölüm)",
    tabServices: "Temel hizmetler (9 bölüm)",
    modules: {
      coursework: {
        title: "Dönem ödevi",
        description:
          "Kapak sayfası, otomatik içindekiler, giriş, üç bölüm, sonuç ve üniversite kurallarına uygun kaynakçayla eksiksiz akademik çalışma.",
        meta: "15 · 19 · 25 · 30 sayfa — Word ve PDF",
        badge: "En çok tercih edilen",
        cta: "Ödeve başla",
        points: ["Kapak ve içindekiler", "3 bölüm + sonuç", "15+ kaynak", "İntihal raporu"],
      },
      "diplom-bmi": {
        title: "Bitirme tezi",
        description:
          "Güncellik, nesne ve konu, yöntem ve uygulamalı analizle eksiksiz bilimsel çerçeve.",
        meta: "40–80 sayfa — özgünlük ve plan",
        badge: "Akademik derece",
        cta: "Tez oluştur",
      },
      referat: {
        title: "Bağımsız çalışma ve rapor",
        description:
          "Ders bazında bağımsız ödevler, raporlar ve bilimsel özetler — yaklaşık iki dakikada.",
        meta: "3–15 sayfa — Word (.docx)",
        cta: "Rapor hazırla",
      },
      "amaliy-ish": {
        title: "Uygulama ve problemler",
        description:
          "İstatistik, ekonometri ve fen bilimlerinde tablo, grafik ve Excel formülleriyle adım adım çözümler.",
        meta: "1–4 problem — tablo, grafik, Excel",
        cta: "Uygulama hazırla",
      },
      presentation: {
        title: "Sunum",
        description: "Savunma için slaytlar: her slayta ana fikirler ve jüri önünde konuşma metni.",
        meta: "8–100 slayt — PPTX ve PDF",
        cta: "Slayt oluştur",
      },
      "exam-prep": {
        title: "Sınava hazırlık",
        description:
          "Sınav sorularının çözümleri, çoktan seçmeli testler ve açıklamalarla sınava hazırlanın.",
        meta: "Sorular · testler · özet",
        cta: "Hazırlığa başla",
      },
      "mock-test": {
        title: "Deneme sınavı",
        description:
          "İngilizce, Rusça veya Türkçe sınava girin ve yapay zekâdan Band / CEFR seviye raporu alın.",
        meta: "IELTS · TRKI · TÖMER",
        cta: "Dil seç",
      },
      "ai-chat": {
        title: "AI Chat",
        description:
          "Ders çalışma ve akademik yazım sorularınıza anında yanıt: konuyu sade anlatır, plan hazırlar, metni bilimsel üsluba getirir ve sohbeti hatırlar.",
        meta: "Soru-cevap — 7/24",
        badge: "Yeni",
        cta: "Sohbeti aç",
        points: ["Konuyu anlatma", "Plan ve giriş", "Metin düzenleme", "Sohbeti hatırlar"],
      },
    },
    token: {
      label: "Bakiye",
      titleA: "3 jeton —",
      titleEm: "ücretsiz.",
      body: "Bir dönem ödevi, rapor, tez veya uygulama bir jetondur. 1 ile 500 arasında jeton satın alın.",
      cta: "Jeton satın al",
    },
    toolsTitle: "Hızlı araçlar",
    toolsAll: "Tüm araçlar",
    tools: [
      "PDF birleştir",
      "PDF sıkıştır",
      "PDF’den Word’e",
      "Kelime sayacı",
      "QR oluşturucu",
      "Şifre oluşturucu",
    ],
    core: [
      {
        title: "Yapay zekâ özgeçmiş (CV) oluşturucu",
        description: "Modern şablonlar, kolay düzenleyici ve tek tıkla PDF veya Word dışa aktarma.",
        meta: "20+ tasarım",
      },
      {
        title: "Kariyer ve mülakat danışmanı",
        description:
          "Özgeçmişinizi güçlendirmek ve mülakatları geçmek için 7/24 yapay zekâ danışmanı.",
        meta: "7/24",
      },
      {
        title: "Yabancı diller ve deneme sınavı",
        description: "IELTS / CEFR seviyenizi belirleyin ve mülakatlara canlı hazırlanın.",
        meta: "3 dil",
      },
      {
        title: "Yapay zekâ yazar ve editör",
        description: "Özgeçmiş, ön yazı ve bilimsel çalışmalar için temiz, etkili metin.",
        meta: "3× daha hızlı",
      },
      {
        title: "ATS uyumu",
        description: "Şirketlerin İK filtrelerinden geçen uluslararası biçimlendirme.",
        meta: "İK standardı",
      },
      {
        title: "Tek tıkla dışa aktarma",
        description: "Birkaç saniyede yüksek kaliteli PDF veya düzenlenebilir Word (.docx).",
        meta: "PDF · DOCX",
      },
      {
        title: "Canlı önizleme",
        description: "Her değişikliği hazır belgede anında görün.",
        meta: "Gerçek zamanlı",
      },
      {
        title: "Profesyonel şablonlar",
        description: "Her alan için uluslararası düzeyde şablon koleksiyonu.",
        meta: "20+ şablon",
      },
      {
        title: "Sürüm geçmişi",
        description:
          "Özgeçmiş kopyalarını isim vererek kaydedin, karşılaştırın ve eskisini tek tıkla geri yükleyin.",
        meta: "Özgeçmiş kopyaları",
      },
    ],
  },
  process: {
    label: "Süreç",
    titleA: "Üç adım.",
    titleEm: "Fazlası yok.",
    lead: "Şablon doldurma, biçimlendirme ve kaynak düzenlemeyle vakit kaybetmeyin — bunları DocNova üstlenir.",
    steps: [
      {
        title: "Konuyu yazın",
        body: "Dersi, konuyu ve uzunluğu girin — ya da öğretmeninizin verdiği konu listesinin fotoğrafını yükleyin.",
        detail: "Konu · ders · sayfa",
      },
      {
        title: "Planı onaylayın",
        body: "DocNova bölüm ve alt bölümlerden oluşan bir plan hazırlar. İsterseniz değiştirin, sonra yazımı başlatın.",
        detail: "Giriş · 3 bölüm · sonuç",
      },
      {
        title: "Hazır belgeyi alın",
        body: "Kapak, içindekiler ve kaynakçayla biçimlendirilmiş çalışmayı Word veya PDF olarak indirin.",
        detail: "DOCX · PDF · PPTX",
      },
    ],
  },
  standards: {
    label: "Kalite",
    titleA: "Akademik gereklilikler —",
    titleEm: "standart olarak.",
    lead: "Her belge, Özbekistan üniversitelerinin güncel biçim kurallarına göre hazırlanır. Biçimlendirmeyi yeniden kontrol etmenize gerek yok.",
    sheet: "Biçim sayfası",
    spec: [
      ["Yazı tipi", "Times New Roman, 14 pt"],
      ["Satır aralığı", "1,5"],
      ["Kenar boşlukları", "sol 25 · sağ, üst, alt 20 mm"],
      ["Yapı", "Kapak · içindekiler · giriş · bölümler · sonuç"],
      ["Kaynaklar", "15+ kaynaklı liste"],
      ["Formatlar", "DOCX · PDF · PPTX"],
    ],
    caption: "Üniversite gerekliliklerine uygun",
    assurances: [
      {
        title: "İntihal ve yapay zekâ dedektörü",
        body: "Teslim etmeden önce özgünlüğü kontrol edin ve sertifika alın.",
      },
      {
        title: "Gizlilik",
        body: "Belgeleriniz kişisel hesabınızda saklanır ve yalnızca size görünür.",
      },
      {
        title: "Uzcard, Humo ve Visa ile ödeme",
        body: "Yerel ödeme sistemleriyle hızlı ve güvenli ödeme.",
      },
      {
        title: "Telegram botu",
        body: "Telefonunuzdan çalışın: tüm bölümler @DocNovaAI_bot üzerinden.",
      },
    ],
  },
  faq: {
    label: "Sorular",
    title: "Sık sorulan sorular",
    helpA: "Cevap bulamadınız mı?",
    helpLink: "Yardım merkezine yazın",
    helpB: ".",
    items: [
      {
        q: "DocNova nedir ve nasıl çalışır?",
        a: "DocNova; öğrenciler, araştırmacılar ve uzmanlar için bir yapay zekâ platformudur. Konuyu ve gereklilikleri girersiniz, sistem birkaç dakikada üniversite standartlarına uygun, içindekiler, bölümler ve sonuç içeren hazır bir Word belgesi oluşturur.",
      },
      {
        q: "Dönem ödevleri ve raporlar ne kadar doğru hazırlanıyor?",
        a: "DocNova, Özbekistan üniversitelerinin güncel standartlarını dikkate alır. Giriş, ana bölüm, uygulamalı analiz, sonuç ve 15’ten fazla kaynaklı kaynakça otomatik oluşturulur.",
      },
      {
        q: "Belgeyi oluşturduktan sonra düzenleyebilir miyim?",
        a: "Evet. Hazır belgeyi Word olarak indirip Microsoft Word veya Google Docs’ta dilediğiniz gibi düzenleyebilirsiniz.",
      },
      {
        q: "Telegram botuyla da kullanabilir miyim?",
        a: "Evet. Resmî DocNova botu (@DocNovaAI_bot) ile dönem ödevi, rapor ve sunumları doğrudan telefonunuzdan oluşturabilirsiniz.",
      },
    ],
  },
  cta: {
    eyebrow: "Başlangıç için 3 ücretsiz jeton",
    titleA: "Sıradaki çalışmanız —",
    titleEm: "bugün hazır.",
    lead: "Kaydolun ve ilk belgenizi birkaç dakikada alın.",
    primary: "Ücretsiz kaydol",
    secondary: "Fiyatları gör",
  },
  footer: {
    tagline: "Öğrenciler ve araştırmacılar için akademik belge platformu.",
    cols: ["Öğrenciler için", "Araçlar", "DocNova"],
    links: {
      students: ["Dönem ödevi", "Bitirme tezi", "Rapor", "Sunum", "Deneme sınavı"],
      tools: ["PDF birleştir", "PDF sıkıştır", "PDF’den Word’e", "Özgeçmiş (CV)", "Tüm araçlar"],
      company: ["Fiyatlandırma", "Yardım merkezi", "Arkadaşlarını davet et", "Gizlilik politikası"],
    },
    rights: "Tüm hakları saklıdır.",
  },
  greeting: {
    title: "Yeni yılda yeni şanslar dileriz!",
    body: "DocNova’ya hoş geldiniz. Derslerinizde ve tüm işlerinizde şans sizinle olsun!",
    button: "Teşekkürler, başlayalım",
  },
  pricing: {
    monthly: "Aylık",
    yearly: "Yıllık",
    perMonth: "/ ay",
    perYear: "/ yıl",
    currency: "UZS",
    forever: "Süresiz ücretsiz",
    promoBadge: "Yılbaşı kampanyası",
    promoTitle: "İlk alışverişe %50 indirim",
    promoNext: "İndirim ilk ödeme için geçerli, sonra",
    promoEndsIn: "Yarı fiyatın bitmesine kalan",
    days: "gün",
    hours: "saat",
    minutes: "dakika",
    seconds: "saniye",
    promoTokens: "Tokenlerde indirim yok.",
    priceChanged: "Fiyat güncellendi. Yeni fiyatı kontrol edip tekrar deneyin.",
    billedMonthly: "Aylık ödenir",
    yearlyPro: "Aylık 31.100 UZS",
    yearlyPremium: "Aylık 55.100 UZS",
    recommended: "Önerilen",
    full: "Tüm özellikler",
    period: "Ödeme dönemi",
    secureTitle: "Güvenilir ve güvenli ödeme",
    secureBody: "Ödemeler yerel ödeme sistemleri üzerinden yapılır.",
    title: "Size uygun tarifeyi seçin",
    subtitle: "Ücretsiz başlayın, gerektiğinde dilediğiniz an üst tarifeye geçin.",
    mostPopular: "En çok tercih edilen",
    startFree: "Ücretsiz başla",
    choosePro: "Pro’yu seç",
    choosePremium: "Premium’u seç",
    perWork: "1 ödev ≈",
    noCard: "kart gerekmez",
    everyMonth: "Her ay",
    trustInstant: "Hemen etkinleşir",
    trustInstantBody: "ödemeden sonra",
    trustCard: "Kart bilgileri",
    trustCardBody: "sitede saklanmaz",
    limits: [
      "Akademik ödev",
      "Sunum",
      "Deneme sınavı",
      "Metin yeniden yazma",
      "AI chat mesajı",
      "Özgeçmiş ATS kontrolü",
    ],
    once: "bir kez",
    art: { essay: "Ödev", coursework: "Dönem ödevi", test: "Deneme", thesis: ["Bitirme", "tezi"] },
    daysLeft: "{n} gün kaldı",
    free: [
      "3 ücretsiz token — dönem ödevi, rapor, tez veya uygulama ödevi",
      "Ayda 3 sunum",
      "Ayda 2 deneme sınavı",
      "Ayda 10 metin yeniden yazma",
      "Ayda 20 yapay zekâ sohbet mesajı",
      "Ayda 3 özgeçmiş ATS kontrolü",
    ],
    pro: [
      "Ayda 30 akademik ödev — dönem ödevi, rapor, tez, uygulama",
      "Ayda 30 sunum",
      "Ayda 10 deneme sınavı",
      "Ayda 50 metin yeniden yazma",
      "Ayda 200 yapay zekâ sohbet mesajı",
      "Ayda 10 özgeçmiş ATS kontrolü",
      "Akademik ödev limiti bittiğinde satın aldığınız tokenlarla devam edin",
    ],
    premium: [
      "Ayda 100 akademik ödev — dönem ödevi, rapor, tez, uygulama",
      "Ayda 100 sunum",
      "Ayda 30 deneme sınavı",
      "Ayda 150 metin yeniden yazma",
      "Ayda 500 yapay zekâ sohbet mesajı",
      "Ayda 30 özgeçmiş ATS kontrolü",
      "Akademik ödev limiti bittiğinde satın aldığınız tokenlarla devam edin",
    ],
  },
};

export const landingCopy: Record<Lang, LandingCopy> = { uz, ru, en, tr };

let uzNewAlphabet: LandingCopy | null = null;

export function useLandingCopy(): LandingCopy {
  const { lang, isNewUz } = useLanguage();
  if (isNewUz) {
    uzNewAlphabet ??= toNewUzbekDeep(uz);
    return uzNewAlphabet;
  }
  return landingCopy[lang] ?? uz;
}
