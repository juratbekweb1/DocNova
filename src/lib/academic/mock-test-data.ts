export interface MockQuestionOption {
  key: "A" | "B" | "C" | "D";
  text: string;
}

export interface MockQuestion {
  id: string;
  category: string;
  question: string;
  options: MockQuestionOption[];
  correctKey: "A" | "B" | "C" | "D";
  explanation: string;
}

export interface LanguageLevelDef {
  id: string;
  name: string;
  shortName: string;
  badge: string;
  group: "cefr" | "ielts" | "trki" | "tomer";
  description: string;
  writingPrompt: {
    topic: string;
    instructions: string;
    placeholder: string;
    suggestedLength: string;
  };
  questions: MockQuestion[];
}

export interface LanguageMockTestData {
  code: "EN" | "RU" | "TR";
  title: string;
  nativeTitle: string;
  flag: string;
  standard: string;
  defaultLevelId: string;
  levels: LanguageLevelDef[];
}

export const ENGLISH_MOCK_DATA: LanguageMockTestData = {
  code: "EN",
  title: "Ingliz tili Mock Test",
  nativeTitle: "English Proficiency Diagnostic Assessment",
  flag: "🇬🇧",
  standard: "CEFR & IELTS Standard",
  defaultLevelId: "B2",
  levels: [
    {
      id: "A1",
      name: "A1 • Boshlang'ich (Beginner)",
      shortName: "A1",
      badge: "Beginner",
      group: "cefr",
      description: "Oddiy jumlalar, kundalik tanishuv, asosiy fe'llar va sodda grammatika sinovi.",
      writingPrompt: {
        topic: "Introducing yourself and your hobbies",
        instructions:
          "O'zingiz haqingizda 3-5 ta sodda jumla yozing (ismingiz, qayerdansiz, nimalarni yoqtirasiz).",
        placeholder:
          "Hello, my name is... I am from Tashkent. I study computer science and I like reading books in my free time...",
        suggestedLength: "30-50 so'z",
      },
      questions: [
        {
          id: "en_a1_1",
          category: "Grammar: Present Simple (to be)",
          question: "My sister and I ______ students at the national university.",
          options: [
            { key: "A", text: "am" },
            { key: "B", text: "is" },
            { key: "C", text: "are" },
            { key: "D", text: "be" },
          ],
          correctKey: "C",
          explanation:
            "'My sister and I' bu ko'plik ('we') olmoshiga teng keladi, shuning uchun Present Simple'da 'are' qo'llaniladi.",
        },
        {
          id: "en_a1_2",
          category: "Grammar: Pronouns & Possessives",
          question: "This is Jasur. ______ works as an IT specialist in Tashkent.",
          options: [
            { key: "A", text: "He" },
            { key: "B", text: "His" },
            { key: "C", text: "Him" },
            { key: "D", text: "She" },
          ],
          correctKey: "A",
          explanation:
            "Gapning egasi (subject) o'rnida kishilik olmoshi 'He' (u - erkak kishi) ishlatiladi.",
        },
        {
          id: "en_a1_3",
          category: "Vocabulary: Daily Routine",
          question: "Every morning, I wake up at 7:00 and have ______ with my family.",
          options: [
            { key: "A", text: "dinner" },
            { key: "B", text: "breakfast" },
            { key: "C", text: "lunch" },
            { key: "D", text: "supper" },
          ],
          correctKey: "B",
          explanation: "Ertalab qilinadigan nonushta ingliz tilida 'breakfast' deb ataladi.",
        },
        {
          id: "en_a1_4",
          category: "Prepositions of Time",
          question: "The English lecture begins ______ 10:00 AM on Wednesday.",
          options: [
            { key: "A", text: "in" },
            { key: "B", text: "on" },
            { key: "C", text: "at" },
            { key: "D", text: "to" },
          ],
          correctKey: "C",
          explanation:
            "Aniq soat ko'rsatilgan vaqtlarda har doim 'at' predlogi ishlatiladi (at 10:00 AM).",
        },
        {
          id: "en_a1_5",
          category: "Reading: Short Message",
          question:
            "Notice on board: 'Library is closed today for renovation. Reopens tomorrow at 9 AM.' — What is TRUE?",
          options: [
            { key: "A", text: "The library is permanently closed." },
            { key: "B", text: "You can visit the library tomorrow morning." },
            { key: "C", text: "The library is open right now." },
            { key: "D", text: "The library only opens at night." },
          ],
          correctKey: "B",
          explanation:
            "E'londa kutubxona ertaga ertalab 9 da qayta ochilishi aytilgan ('Reopens tomorrow at 9 AM').",
        },
      ],
    },
    {
      id: "A2",
      name: "A2 • Quyi o'rta (Elementary)",
      shortName: "A2",
      badge: "Elementary",
      group: "cefr",
      description: "O'tgan zamon, qiyosiy darajalar, modal fe'llar va kundalik muloqot leksikasi.",
      writingPrompt: {
        topic: "A memorable weekend or trip with friends",
        instructions:
          "Do'stlaringiz bilan o'tgan qiziqarli dam olish kuni yoki sayohat haqida 4-6 jumla yozing.",
        placeholder:
          "Last weekend, my university friends and I went to the mountains in Chimgan. The weather was fantastic and we had a great picnic...",
        suggestedLength: "50-80 so'z",
      },
      questions: [
        {
          id: "en_a2_1",
          category: "Grammar: Past Simple",
          question:
            "Yesterday afternoon, our professor ______ an engaging presentation about machine learning.",
          options: [
            { key: "A", text: "give" },
            { key: "B", text: "gives" },
            { key: "C", text: "gave" },
            { key: "D", text: "giving" },
          ],
          correctKey: "C",
          explanation:
            "'Yesterday afternoon' o'tgan zamon kalit so'zi bo'lgani sababli noto'g'ri fe'lning 2-shakli 'gave' to'g'ri keladi.",
        },
        {
          id: "en_a2_2",
          category: "Grammar: Modals of Ability & Rules",
          question: "Students ______ borrow up to five books from the campus library at a time.",
          options: [
            { key: "A", text: "can" },
            { key: "B", text: "must to" },
            { key: "C", text: "should to" },
            { key: "D", text: "ought" },
          ],
          correctKey: "A",
          explanation:
            "'Can' modali ruxsat va imkoniyatni bildiradi va o'zidan keyin 'to' yuklamasisiz fe'l oladi.",
        },
        {
          id: "en_a2_3",
          category: "Grammar: Comparatives",
          question: "This scientific textbook is ______ than the previous edition.",
          options: [
            { key: "A", text: "more useful" },
            { key: "B", text: "usefuler" },
            { key: "C", text: "most useful" },
            { key: "D", text: "as useful" },
          ],
          correctKey: "A",
          explanation:
            "Ko'p bo'g'inli sifatlarning qiyosiy darajasi 'more + adjective' orqali yasaladi (more useful than).",
        },
        {
          id: "en_a2_4",
          category: "Vocabulary: Academic Collocations",
          question:
            "In order to pass the final examination, you must ______ attention during the seminar.",
          options: [
            { key: "A", text: "make" },
            { key: "B", text: "pay" },
            { key: "C", text: "take" },
            { key: "D", text: "give" },
          ],
          correctKey: "B",
          explanation:
            "Ingliz tilida e'tibor qaratmoq iborasi barqaror birikma bo'lib, 'pay attention' shaklida qo'llaniladi.",
        },
        {
          id: "en_a2_5",
          category: "Reading: Email Comprehension",
          question:
            "Email: 'Dear students, the submission deadline for your term paper is postponed from Friday to next Tuesday.' — What happened?",
          options: [
            { key: "A", text: "Students have more time to submit their work." },
            { key: "B", text: "The term paper was cancelled." },
            { key: "C", text: "The deadline is earlier than expected." },
            { key: "D", text: "Term paper is replaced by an oral exam." },
          ],
          correctKey: "A",
          explanation:
            "'Postponed from Friday to next Tuesday' topshirish muddati uzaytirilganini (ko'proq vaqt berilganini) bildiradi.",
        },
      ],
    },
    {
      id: "B1",
      name: "B1 • O'rta (Intermediate)",
      shortName: "B1",
      badge: "Intermediate",
      group: "cefr",
      description:
        "Murakkab zamonlar (Present Perfect), bog'lovchilar, shart mayllari va matn xulosalari.",
      writingPrompt: {
        topic: "Online learning vs Traditional classroom education",
        instructions:
          "Masofaviy ta'lim an'anaviy universitet darslaridan afzalroqmi? O'z fikringizni argumentlar bilan yozing.",
        placeholder:
          "In my opinion, online education offers remarkable flexibility for self-paced study. However, traditional classrooms provide direct social interaction...",
        suggestedLength: "70-100 so'z",
      },
      questions: [
        {
          id: "en_b1_1",
          category: "Grammar: Present Perfect vs Past Simple",
          question:
            "Our research group ______ three peer-reviewed articles since the beginning of this academic year.",
          options: [
            { key: "A", text: "published" },
            { key: "B", text: "has published" },
            { key: "C", text: "was publishing" },
            { key: "D", text: "had published" },
          ],
          correctKey: "B",
          explanation:
            "'Since the beginning of this academic year' davom etayotgan oraliq va natijani ifodalagani uchun Present Perfect ('has published') talab qilinadi.",
        },
        {
          id: "en_b1_2",
          category: "Grammar: Second Conditional",
          question:
            "If the university ______ additional computing servers, the students would finish their AI projects faster.",
          options: [
            { key: "A", text: "provides" },
            { key: "B", text: "provided" },
            { key: "C", text: "will provide" },
            { key: "D", text: "had provide" },
          ],
          correctKey: "B",
          explanation:
            "Second Conditional qoidasiga ko'ra: If + Past Simple (provided) -> would + bare infinitive (would finish).",
        },
        {
          id: "en_b1_3",
          category: "Vocabulary: Phrasal Verbs",
          question:
            "Because of the sudden power outage in the laboratory, the researchers had to ______ the experiment.",
          options: [
            { key: "A", text: "call off" },
            { key: "B", text: "look after" },
            { key: "C", text: "take off" },
            { key: "D", text: "get along" },
          ],
          correctKey: "A",
          explanation:
            "'Call off' iborali fe'li 'bekor qilmoq / to'xtatmoq' (cancel) ma'nosini beradi.",
        },
        {
          id: "en_b1_4",
          category: "Grammar: Relative Clauses",
          question:
            "The academic advisor ______ supervised our senior graduation thesis has received an honorary professorship.",
          options: [
            { key: "A", text: "which" },
            { key: "B", text: "who" },
            { key: "C", text: "whom" },
            { key: "D", text: "whose" },
          ],
          correctKey: "B",
          explanation:
            "Insonlarga nisbatan ega vazifasida kelgan bog'lovchi olmosh 'who' hisoblanadi.",
        },
        {
          id: "en_b1_5",
          category: "Reading: Renewable Energy Adoption",
          question:
            "Text: 'While solar energy adoption has surged by 40% in sunny regions, battery storage scalability remains a primary hurdle.' — What is the main challenge?",
          options: [
            { key: "A", text: "Lack of sunlight in most countries." },
            { key: "B", text: "Storing the generated energy efficiently at scale." },
            { key: "C", text: "High public opposition to solar panels." },
            { key: "D", text: "Rapid decay of solar panel materials." },
          ],
          correctKey: "B",
          explanation:
            "'Battery storage scalability remains a primary hurdle' jumlasi asosiy muammo energiyani saqlash ekanligini ko'rsatadi.",
        },
      ],
    },
    {
      id: "B2",
      name: "B2 • Yuqori o'rta (Upper-Intermediate)",
      shortName: "B2",
      badge: "Upper-Intermediate",
      group: "cefr",
      description:
        "Aralash shart mayli, passiv strukturalar, idiomatik birikmalar va akademik insho.",
      writingPrompt: {
        topic: "Artificial Intelligence in higher education",
        instructions:
          "Universitet talabalari mustaqil ta'lim va kurs ishlarida AI vositalaridan erkin foydalanishi kerakmi? Baholang.",
        placeholder:
          "In modern academia, generative artificial intelligence represents both an unprecedented opportunity and a potential pedagogical dilemma...",
        suggestedLength: "100-140 so'z",
      },
      questions: [
        {
          id: "en_b2_1",
          category: "Grammar: Mixed / Third Conditionals",
          question:
            "If the municipal government ______ stricter emissions regulations earlier, air pollution levels would be considerably lower today.",
          options: [
            { key: "A", text: "enacted" },
            { key: "B", text: "had enacted" },
            { key: "C", text: "will enact" },
            { key: "D", text: "would have enacted" },
          ],
          correctKey: "B",
          explanation:
            "O'tmishdagi harakatning (had enacted) bugungi kundagi natijasini (would be lower today) bildiruvchi Mixed Conditional turi.",
        },
        {
          id: "en_b2_2",
          category: "Lexis: Academic Collocations",
          question:
            "The doctoral candidate presented a compelling thesis that ran ______ to the conventional economic theories of the decade.",
          options: [
            { key: "A", text: "opposite" },
            { key: "B", text: "reverse" },
            { key: "C", text: "counter" },
            { key: "D", text: "contradiction" },
          ],
          correctKey: "C",
          explanation:
            "'Run counter to' barqaror akademik iborasi 'biror qoidaga zid / teskari kelmoq' degan ma'noni beradi.",
        },
        {
          id: "en_b2_3",
          category: "Advanced Structure: Inversion",
          question:
            "Not only ______ the strict deadline for the research grant submission, but she also secured supplementary funding.",
          options: [
            { key: "A", text: "did she meet" },
            { key: "B", text: "she met" },
            { key: "C", text: "she has met" },
            { key: "D", text: "had she meet" },
          ],
          correctKey: "A",
          explanation:
            "'Not only' jumlasi gap boshida kelsa, inversiya yuzaga keladi: Not only + yordamchi fe'l (did) + ega (she) + asosiy fe'l (meet).",
        },
        {
          id: "en_b2_4",
          category: "Vocabulary: Academic Register",
          question:
            "The full integration of the automated logistics framework yielded a ______ improvement in overall supply-chain efficiency.",
          options: [
            { key: "A", text: "substantial-like" },
            { key: "B", text: "big-time" },
            { key: "C", text: "gigantic" },
            { key: "D", text: "substantial" },
          ],
          correctKey: "D",
          explanation:
            "Akademik va rasmiy uslubda 'sezilarli / jiddiy o'sish' uchun 'substantial improvement' colocationi to'g'ri hisoblanadi.",
        },
        {
          id: "en_b2_5",
          category: "Reading: Critical Inference",
          question:
            "The recent study reveals that while remote academic work enhances student autonomy, it may inadvertently ______ collaborative peer synergy if left unmanaged.",
          options: [
            { key: "A", text: "accelerate" },
            { key: "B", text: "undermine" },
            { key: "C", text: "bolster" },
            { key: "D", text: "rectify" },
          ],
          correctKey: "B",
          explanation:
            "'Undermine' so'zi 'putur yetkazmoq / zaiflashtirmoq' ma'nosida bo'lib, kontekstga ('inadvertently undermine collaborative synergy') to'liq mos keladi.",
        },
      ],
    },
    {
      id: "C1",
      name: "C1 • Ilg'or (Advanced)",
      shortName: "C1",
      badge: "Advanced",
      group: "cefr",
      description:
        "Murakkab inversiyalar, subyunktiv konstruksiyalar, nozik sinonimlar va chuqur akademik tahlil.",
      writingPrompt: {
        topic: "Technological disruption and the future of human intellectual autonomy",
        instructions:
          "Avtomatlashtirish insonning tanqidiy fikrlashiga qanday ta'sir o'tkazmoqda? 3-5 ta puxta argumentativ jumla yozing.",
        placeholder:
          "The accelerated proliferation of cognitive technologies poses profound epistemological questions regarding human epistemic agency...",
        suggestedLength: "120-160 so'z",
      },
      questions: [
        {
          id: "en_c1_1",
          category: "Grammar: Advanced Subjunctive",
          question:
            "It is absolutely imperative that the international ethics committee ______ immediate guidelines regarding genetic sequencing.",
          options: [
            { key: "A", text: "establishes" },
            { key: "B", text: "establish" },
            { key: "C", text: "established" },
            { key: "D", text: "will establish" },
          ],
          correctKey: "B",
          explanation:
            "Formal Subjunctive qoidasiga binoan 'It is imperative that + subject + bare infinitive (establish)' ishlatiladi.",
        },
        {
          id: "en_c1_2",
          category: "Lexis: Nuanced Idiomatic Usage",
          question:
            "The sudden resignation of the chief economist came as a bolt from the ______ to everyone on the board.",
          options: [
            { key: "A", text: "sky" },
            { key: "B", text: "blue" },
            { key: "C", text: "dark" },
            { key: "D", text: "storm" },
          ],
          correctKey: "B",
          explanation:
            "'A bolt from the blue' — kutilmaganda, go'yo ochiq osmondan chaqmoq chaqqandek yuz bergan voqeani anglatuvchi mashhur ingliz idiomi.",
        },
        {
          id: "en_c1_3",
          category: "Advanced Structure: Negative Inversion",
          question:
            "Under no circumstances ______ laboratory personnel permitted to bypass secondary biosecurity protocols.",
          options: [
            { key: "A", text: "is" },
            { key: "B", text: "are" },
            { key: "C", text: "were" },
            { key: "D", text: "has been" },
          ],
          correctKey: "B",
          explanation:
            "'Personnel' so'zi jamoaviy ko'plik oti bo'lib, inversiyada hozirgi zamonda 'Under no circumstances are personnel permitted' talab etiladi.",
        },
        {
          id: "en_c1_4",
          category: "Vocabulary: Epistemological Register",
          question:
            "His monograph offers a ______ critique of neoliberal economic dogma, exposing its theoretical vulnerabilities.",
          options: [
            { key: "A", text: "trenchant" },
            { key: "B", text: "bluntly" },
            { key: "C", text: "shallow" },
            { key: "D", text: "scattered" },
          ],
          correctKey: "A",
          explanation:
            "'Trenchant' — o'tkir, keskin, teran va asosli tanqid (trenchant critique) ma'nosidagi yuqori C1 darajali so'z.",
        },
        {
          id: "en_c1_5",
          category: "Reading: Complex Academic Abstract",
          question:
            "Abstract: 'Although early empirical indicators corroborated the hypothesis, longitudinal re-evaluation revealed that the apparent correlation was merely epiphenomenal.' — What did the re-evaluation show?",
          options: [
            { key: "A", text: "The relationship was direct and undeniably causal." },
            {
              key: "B",
              text: "The initial correlation was a secondary by-product rather than a causal link.",
            },
            { key: "C", text: "The entire dataset had been fabricated by technicians." },
            { key: "D", text: "The hypothesis was proven beyond any mathematical dispute." },
          ],
          correctKey: "B",
          explanation:
            "'Epiphenomenal' hodisa boshqa asosiy sababning ikkilamchi hosilasi (by-product) ekanligini, to'g'ridan-to'g'ri sabab emasligini bildiradi.",
        },
      ],
    },
    {
      id: "C2",
      name: "C2 • Mukammal (Proficiency)",
      shortName: "C2",
      badge: "Proficiency",
      group: "cefr",
      description:
        "Ona tili darajasidagi ritorika, stilistik nozikliklar, arxaik va falsafiy sintaksis.",
      writingPrompt: {
        topic: "The epistemological boundaries of empirical scientific paradigms",
        instructions:
          "Ilmiy bilim chegaralari va post-empirik nazariyalar to'g'risida akademik uslubda tahliliy fikr bildiring.",
        placeholder:
          "The contemporary trajectory of fundamental physics increasingly challenges the strict falsificationist demarcation criterion articulated by Popper...",
        suggestedLength: "140-180 so'z",
      },
      questions: [
        {
          id: "en_c2_1",
          category: "Syntax: Rare Inversion & Fronting",
          question:
            "Little ______ of the tectonic geopolitical realignments that would dismantle the postwar consensus within a fortnight.",
          options: [
            { key: "A", text: "did the diplomats conceive" },
            { key: "B", text: "the diplomats conceived" },
            { key: "C", text: "had the diplomats conceived" },
            { key: "D", text: "were the diplomats conceiving" },
          ],
          correctKey: "A",
          explanation:
            "'Little did [subject] [verb]' formulasi kamyob salbiy inkor inversiyasi bo'lib, o'tgan zamonda 'did the diplomats conceive' to'g'ri.",
        },
        {
          id: "en_c2_2",
          category: "Advanced Lexis: Archaic/Literary Register",
          question:
            "The author speaks of the lost empire with an air of ______ nostalgia, weaving sorrow with lyrical elegance.",
          options: [
            { key: "A", text: "poignant" },
            { key: "B", text: "pungent" },
            { key: "C", text: "pertinent" },
            { key: "D", text: "petulant" },
          ],
          correctKey: "A",
          explanation:
            "'Poignant nostalgia' — qalbni larzaga soluvchi, ta'sirchan va chuqur mungli qo'msash tuyg'usini ifodalovchi yuksak adabiy kolokatsiya.",
        },
        {
          id: "en_c2_3",
          category: "Prepositional Nuances",
          question:
            "The minister’s remarks, taken in ______ with previous declarations, signal a categorical pivot in foreign policy.",
          options: [
            { key: "A", text: "tandem" },
            { key: "B", text: "conjunction" },
            { key: "C", text: "accordance" },
            { key: "D", text: "consonance" },
          ],
          correctKey: "B",
          explanation:
            "'In conjunction with' — birgalikda, qo'shib qaralganda degan ma'noni ifodalovchi aniq ifoda.",
        },
        {
          id: "en_c2_4",
          category: "Advanced Discourse Markers",
          question:
            "The experimental apparatus malfunctioned twice; ______, the calibration anomalies did not compromise the overarching validity of the measurements.",
          options: [
            { key: "A", text: "nonetheless" },
            { key: "B", text: "conversely" },
            { key: "C", text: "thereby" },
            { key: "D", text: "henceforth" },
          ],
          correctKey: "A",
          explanation:
            "'Nonetheless' (shunga qaramay) avvalgi jumlada aytilgan qiyinchilikka zid bo'lgan ijobiy xulosani bog'laydi.",
        },
        {
          id: "en_c2_5",
          category: "Reading: Hermeneutic Complexity",
          question:
            "Passage: 'Rather than a monistic teleology, the historian posits a polyphonic tapestry of contingencies, disavowing any overarching determinism.' — The author believes history is:",
          options: [
            { key: "A", text: "Predetermined by a singular guiding economic force." },
            {
              key: "B",
              text: "A complex weave of independent, unpredictable events without a single final goal.",
            },
            { key: "C", text: "Entirely devoid of human consciousness or action." },
            { key: "D", text: "A linear progression toward universal democracy." },
          ],
          correctKey: "B",
          explanation:
            "'Polyphonic tapestry of contingencies, disavowing overarching determinism' xilma-xil va oldindan belgilanmagan tasodiflar to'qimasini bildiradi.",
        },
      ],
    },
    {
      id: "IELTS-4-5",
      name: "IELTS 4.0 — 5.0 • Foundation",
      shortName: "IELTS 4-5",
      badge: "IELTS Band 4-5",
      group: "ielts",
      description:
        "IELTS General & Academic kirish bosqichi. Asosiy jumlalar va Task 1/2 leksikasi.",
      writingPrompt: {
        topic: "IELTS Task 2: Public transport vs Private cars",
        instructions:
          "Do you agree that governments should make public transportation free for all citizens? Write 3-4 clear sentences.",
        placeholder:
          "In my opinion, providing free public transport has many advantages for citizens. It reduces traffic congestion in cities...",
        suggestedLength: "60-90 so'z",
      },
      questions: [
        {
          id: "ielts_low_1",
          category: "IELTS Grammar: Tense Consistency",
          question:
            "Over the last five years, urban population ______ steadily in developing nations.",
          options: [
            { key: "A", text: "has grown" },
            { key: "B", text: "grew" },
            { key: "C", text: "is grow" },
            { key: "D", text: "grow" },
          ],
          correctKey: "A",
          explanation:
            "IELTS Task 1 trend tasvirlarida 'Over the last five years' iborasi bilan Present Perfect ('has grown') ishlatiladi.",
        },
        {
          id: "ielts_low_2",
          category: "IELTS Cohesion: Linking Devices",
          question:
            "Studying abroad provides broad cultural exposure; ______, it can be financially burdensome.",
          options: [
            { key: "A", text: "however" },
            { key: "B", text: "moreover" },
            { key: "C", text: "because" },
            { key: "D", text: "so that" },
          ],
          correctKey: "A",
          explanation:
            "Qarama-qarshi tomonni taqdim etishda 'however' (biroq / ammo) bog'lovchisi to'g'ri keladi.",
        },
        {
          id: "ielts_low_3",
          category: "IELTS Lexis: Paraphrasing",
          question: "Choose the best academic synonym for 'a big increase':",
          options: [
            { key: "A", text: "a substantial rise" },
            { key: "B", text: "a giant up" },
            { key: "C", text: "a large climb-up" },
            { key: "D", text: "a huge jump-out" },
          ],
          correctKey: "A",
          explanation:
            "'Substantial rise' IELTS Academic Task 1 hisobotlarida yuqori baholanuvchi rasmiy sinonimdir.",
        },
        {
          id: "ielts_low_4",
          category: "IELTS Grammar: Passive Voice",
          question:
            "Plastic waste ______ collected and recycled by municipal sanitation teams every week.",
          options: [
            { key: "A", text: "is" },
            { key: "B", text: "are" },
            { key: "C", text: "has" },
            { key: "D", text: "being" },
          ],
          correctKey: "A",
          explanation:
            "'Plastic waste' sanalmaydigan birlik ot, shuning uchun 'is collected' shaklida passive voice qo'llaniladi.",
        },
        {
          id: "ielts_low_5",
          category: "IELTS Reading: True / False / Not Given",
          question:
            "Passage: 'The solar farm was completed six months ahead of schedule in March 2024.' — Statement: 'The project experienced unexpected construction delays.'",
          options: [
            { key: "A", text: "TRUE" },
            { key: "B", text: "FALSE" },
            { key: "C", text: "NOT GIVEN" },
            { key: "D", text: "CANNOT BE DETERMINED" },
          ],
          correctKey: "B",
          explanation:
            "Loyiha rejadagidan 6 oy oldinroq yakunlangan ('six months ahead of schedule'), demak kechikish bo'lgan degan da'vo FALSE.",
        },
      ],
    },
    {
      id: "IELTS-5.5-6.5",
      name: "IELTS 5.5 — 6.5 • Competent",
      shortName: "IELTS 5.5-6.5",
      badge: "IELTS Band 5.5-6.5",
      group: "ielts",
      description:
        "Universitet bakalavr va magistratura kirish darajasi. Academic Writing va murakkab leksika.",
      writingPrompt: {
        topic: "IELTS Task 2: Environmental Responsibility",
        instructions:
          "Some argue that individuals can do little to protect the environment and only governments can make a difference. To what extent do you agree or disagree?",
        placeholder:
          "While governmental policy undeniably dictates industrial regulations and green infrastructure, individual agency plays an indispensable complementary role...",
        suggestedLength: "100-140 so'z",
      },
      questions: [
        {
          id: "ielts_mid_1",
          category: "IELTS Grammar: Complex Sentences",
          question:
            "Had the research committee examined the qualitative parameters, the conclusions ______ markedly different.",
          options: [
            { key: "A", text: "would be" },
            { key: "B", text: "would have been" },
            { key: "C", text: "will have been" },
            { key: "D", text: "had been" },
          ],
          correctKey: "B",
          explanation: "Inverted 3rd Conditional: Had + Subject + V3, Subject + would have + V3.",
        },
        {
          id: "ielts_mid_2",
          category: "IELTS Lexical Resource: Academic Collocations",
          question:
            "The rapid expansion of urban sprawl poses a grave ______ to local biodiversity and wetland preservation.",
          options: [
            { key: "A", text: "threat" },
            { key: "B", text: "danger-like" },
            { key: "C", text: "fear" },
            { key: "D", text: "loss" },
          ],
          correctKey: "A",
          explanation:
            "'Pose a grave threat to...' IELTS writing mezonlarida Band 7+ colocation hisoblanadi.",
        },
        {
          id: "ielts_mid_3",
          category: "IELTS Grammar: Hedging (Cautious Language)",
          question:
            "The empirical findings ______ suggest that socioeconomic factors exert a decisive influence on student retention.",
          options: [
            { key: "A", text: "strongly" },
            { key: "B", text: "absolute" },
            { key: "C", text: "entire" },
            { key: "D", text: "strict" },
          ],
          correctKey: "A",
          explanation:
            "Akademik til me'yorida 'strongly suggest' (qat'iy ko'rsatmoq) ma'qul tushunchadir.",
        },
        {
          id: "ielts_mid_4",
          category: "IELTS Grammar: Participle Clauses",
          question:
            "______ across multiple geographical zones, the migratory bird species exhibits diverse behavioral adaptations.",
          options: [
            { key: "A", text: "Observed" },
            { key: "B", text: "Observing" },
            { key: "C", text: "Having observe" },
            { key: "D", text: "Observe" },
          ],
          correctKey: "A",
          explanation:
            "Qisqartirilgan passiv qo'shma gap: '(When it is) observed across multiple zones...'.",
        },
        {
          id: "ielts_mid_5",
          category: "IELTS Reading: Heading Matching & Tone",
          question:
            "Passage excerpt: 'Far from triggering catastrophic unemployment, automated machinery historically redistributes labor toward technical maintenance and strategic oversight.' — The author's viewpoint on automation is:",
          options: [
            { key: "A", text: "Deeply pessimistic about job elimination." },
            { key: "B", text: "Balanced and historically contextualized." },
            { key: "C", text: "Unconditionally hostile to new technology." },
            { key: "D", text: "Indifferent to workforce welfare." },
          ],
          correctKey: "B",
          explanation:
            "Muallif vahimaga berilmasdan, tarixiy tajribaga tayanib muvozanatli yondashuvni ('historically redistributes labor') ilgari suradi.",
        },
      ],
    },
    {
      id: "IELTS-7-8.5",
      name: "IELTS 7.0 — 8.5 • Expert / Academic",
      shortName: "IELTS 7-8.5",
      badge: "IELTS Band 7.0-8.5",
      group: "ielts",
      description:
        "Xalqaro grantlar (Chevening, DAAD, Fulbright) va nufuzli PhD dasturlari talabiga mos yuqori daraja.",
      writingPrompt: {
        topic: "IELTS Task 2: Epistemic Integrity in the Era of Generative AI",
        instructions:
          "Evaluate whether the widespread utilization of autonomous intelligence undermines scholarly integrity and originality. Provide critical examples.",
        placeholder:
          "The ubiquitous assimilation of artificial intelligence into scholastic inquiry has sparked a vigorous discourse regarding academic authenticity...",
        suggestedLength: "140-180 so'z",
      },
      questions: [
        {
          id: "ielts_high_1",
          category: "IELTS Inversion & Negative Fronting",
          question:
            "Seldom ______ such unanimous scientific consensus emerged regarding the anthropogenic origins of atmospheric volatility.",
          options: [
            { key: "A", text: "has" },
            { key: "B", text: "have" },
            { key: "C", text: "did" },
            { key: "D", text: "was" },
          ],
          correctKey: "A",
          explanation:
            "'Seldom has such consensus emerged' — consensus birlik ot bo'lgani sababli 'has' tanlanadi.",
        },
        {
          id: "ielts_high_2",
          category: "IELTS Academic Word List: Band 8+ Lexis",
          question:
            "The administration enacted stringent measures to ______ the rampant spread of financial speculation.",
          options: [
            { key: "A", text: "curb" },
            { key: "B", text: "curb-down" },
            { key: "C", text: "hold-offed" },
            { key: "D", text: "step-back" },
          ],
          correctKey: "A",
          explanation:
            "'To curb' — cheklash, jilovlash ma'nosini beruvchi akademik yuqori darajali fe'l.",
        },
        {
          id: "ielts_high_3",
          category: "IELTS Cleft Sentences & Focus",
          question:
            "It was not until the statistical anomaly was verified by independent peers ______ the paper was accepted for publication.",
          options: [
            { key: "A", text: "that" },
            { key: "B", text: "when" },
            { key: "C", text: "which" },
            { key: "D", text: "then" },
          ],
          correctKey: "A",
          explanation:
            "'It was not until... that...' formulasi ingliz tili akademik grammatikasida qat'iy qoidadir.",
        },
        {
          id: "ielts_high_4",
          category: "IELTS Academic Lexis: Collocations",
          question:
            "The empirical discrepancies between the predictive model and actual observations proved to be entirely ______.",
          options: [
            { key: "A", text: "negligible" },
            { key: "B", text: "ignorable-like" },
            { key: "C", text: "smallish" },
            { key: "D", text: "tiny-minded" },
          ],
          correctKey: "A",
          explanation:
            "'Negligible' — e'tiborga olmasa bo'ladigan darajada oz, arzimagan ma'nosidagi akademik termin.",
        },
        {
          id: "ielts_high_5",
          category: "IELTS Reading: Critical Synthesis",
          question:
            "Passage: 'Far from vindicating the isolationist paradigm, the macro-data unequivocally corroborates systemic interdependence across sovereign debt markets.' — What does the macro-data show?",
          options: [
            {
              key: "A",
              text: "National economies operate completely independently of world events.",
            },
            { key: "B", text: "Sovereign debt markets are deeply interconnected globally." },
            { key: "C", text: "The isolationist theory has finally been proven accurate." },
            { key: "D", text: "Macro-economic statistics are unreliable across borders." },
          ],
          correctKey: "B",
          explanation:
            "'Corroborates systemic interdependence' — xalqaro qarz bozorlari bir-biriga chuqur bog'liq ekanligini tasdiqlaydi.",
        },
      ],
    },
  ],
};

export const RUSSIAN_MOCK_DATA: LanguageMockTestData = {
  code: "RU",
  title: "Rus tili Mock Test",
  nativeTitle: "Диагностическое тестирование по русскому языку (ТРКИ & CEFR)",
  flag: "🇷🇺",
  standard: "ТРКИ (TORFL) & CEFR",
  defaultLevelId: "B2",
  levels: [
    {
      id: "A1",
      name: "A1 • Boshlang'ich (Элементарный)",
      shortName: "A1",
      badge: "A1 • Beginner",
      group: "cefr",
      description: "Ознакомление, род и число существительных, простые глаголы настоящего времени.",
      writingPrompt: {
        topic: "Рассказ о себе и своем городе",
        instructions:
          "Напишите 3-4 простых предложения: как вас зовут, откуда вы и где учитесь/работаете.",
        placeholder:
          "Здравствуйте! Меня зовут Алишер. Я живу в Ташкенте. Я студент университета и изучаю экономику...",
        suggestedLength: "30-50 слов",
      },
      questions: [
        {
          id: "ru_a1_1",
          category: "Грамматика: Род существительных",
          question: "В русском языке слово 'здание' относится к ______ роду.",
          options: [
            { key: "A", text: "мужскому" },
            { key: "B", text: "женскому" },
            { key: "C", text: "среднему" },
            { key: "D", text: "общему" },
          ],
          correctKey: "C",
          explanation: "Существительные на -ие (здание, собрание) относятся к среднему роду.",
        },
        {
          id: "ru_a1_2",
          category: "Грамматика: Предложный падеж места",
          question: "Сейчас студенты занимаются ______.",
          options: [
            { key: "A", text: "библиотека" },
            { key: "B", text: "в библиотеку" },
            { key: "C", text: "в библиотеке" },
            { key: "D", text: "с библиотекой" },
          ],
          correctKey: "C",
          explanation: "Вопрос 'где?' требует предложного падежа с предлогом 'в': 'в библиотеке'.",
        },
        {
          id: "ru_a1_3",
          category: "Лексика: Время суток и приветствия",
          question: "Когда мы встречаем друга в два часа дня, мы обычно говорим: '______!'",
          options: [
            { key: "A", text: "Доброе утро" },
            { key: "B", text: "Добрый день" },
            { key: "C", text: "Спокойной ночи" },
            { key: "D", text: "До свидания" },
          ],
          correctKey: "B",
          explanation: "В дневное время принято стандартное вежливое приветствие: 'Добрый день!'.",
        },
        {
          id: "ru_a1_4",
          category: "Грамматика: Спряжение глаголов",
          question: "Каждое воскресенье моя семья ______ в центральном парке.",
          options: [
            { key: "A", text: "гуляет" },
            { key: "B", text: "гуляют" },
            { key: "C", text: "гуляю" },
            { key: "D", text: "гулять" },
          ],
          correctKey: "A",
          explanation:
            "Слово 'семья' — существительное 3-го лица ед. ч. женского рода (она гуляет).",
        },
        {
          id: "ru_a1_5",
          category: "Чтение: Простое расписание",
          question:
            "Объявление: 'Университетская столовая открыта с 08:30 до 16:00.' — Какое утверждение верно?",
          options: [
            { key: "A", text: "Столовая не работает днем." },
            { key: "B", text: "В 13:00 столовая открыта для посетителей." },
            { key: "C", text: "Столовая открывается вечером в 18:00." },
            { key: "D", text: "Столовая работает круглосуточно." },
          ],
          correctKey: "B",
          explanation: "Период с 08:30 до 16:00 охватывает обеденное время в 13:00.",
        },
      ],
    },
    {
      id: "A2",
      name: "A2 • Quyi o'rta (Базовый)",
      shortName: "A2",
      badge: "A2 • Elementary",
      group: "cefr",
      description: "Падежная система, глаголы движения с приставками, прошедшее и будущее время.",
      writingPrompt: {
        topic: "Мой любимый день недели или поездка",
        instructions: "Опишите ваш обычный день или запомнившуюся поездку (4-6 предложений).",
        placeholder:
          "В прошлую субботу мы с семьёй ездили в Самарканд. Погода была тёплой и солнечной, мы посетили площадь Регистан...",
        suggestedLength: "50-80 слов",
      },
      questions: [
        {
          id: "ru_a2_1",
          category: "Падежи: Родительный падеж отсутствия",
          question: "К сожалению, сегодня на лекции не было ______ преподавателя.",
          options: [
            { key: "A", text: "наш" },
            { key: "B", text: "нашего" },
            { key: "C", text: "нашему" },
            { key: "D", text: "нашем" },
          ],
          correctKey: "B",
          explanation: "Слово 'не было' требует родительного падежа: кого? 'нашего преподавателя'.",
        },
        {
          id: "ru_a2_2",
          category: "Глаголы движения с приставками",
          question: "Поезд из Бухары ______ в Ташкент ровно в 9 часов утра.",
          options: [
            { key: "A", text: "прибыл" },
            { key: "B", text: "убыл" },
            { key: "C", text: "перешёл" },
            { key: "D", text: "дошёл" },
          ],
          correctKey: "A",
          explanation: "Прибытие транспорта на конечную станцию обозначается глаголом 'прибыл'.",
        },
        {
          id: "ru_a2_3",
          category: "Дательный падеж адресата",
          question: "После семинара студенты подошли к ______ и задали вопросы.",
          options: [
            { key: "A", text: "профессор" },
            { key: "B", text: "профессору" },
            { key: "C", text: "профессоре" },
            { key: "D", text: "профессором" },
          ],
          correctKey: "B",
          explanation: "Предлог 'к' требует дательного падежа: подойти к кому? 'к профессору'.",
        },
        {
          id: "ru_a2_4",
          category: "Степени сравнения прилагательных",
          question: "Эта научная статья оказалась намного ______, чем мы ожидали.",
          options: [
            { key: "A", text: "интереснее" },
            { key: "B", text: "самый интересный" },
            { key: "C", text: "интересно" },
            { key: "D", text: "более интересный" },
          ],
          correctKey: "A",
          explanation:
            "Сравнительная степень со словом 'намного' образуется с суффиксом -ее: 'намного интереснее'.",
        },
        {
          id: "ru_a2_5",
          category: "Чтение и ориентирование в тексте",
          question:
            "Инструкция: 'Для продления читательского билета необходимо предъявить студенческий билет в зале №1 до 17:00.' — Что нужно сделать?",
          options: [
            { key: "A", text: "Купить новый билет в кассе." },
            { key: "B", text: "Показать студенческий билет в первом зале вовремя." },
            { key: "C", text: "Оставить книги у дежурного библиотекаря." },
            { key: "D", text: "Прийти в библиотеку после пяти вечера." },
          ],
          correctKey: "B",
          explanation: "Текст прямо указывает: предъявить студенческий билет в зале №1 до 17:00.",
        },
      ],
    },
    {
      id: "B1",
      name: "B1 • O'rta daraja (Первый сертификационный)",
      shortName: "B1",
      badge: "B1 • Intermediate",
      group: "cefr",
      description: "Виды глаголов, причастия, сложноподчиненные предложения и деловая переписка.",
      writingPrompt: {
        topic: "Электронное письмо коллеге или преподавателю",
        instructions:
          "Напишите письмо научному руководителю с просьбой согласовать тему курсовой работы (60-90 слов).",
        placeholder:
          "Уважаемый профессор! Обращаюсь к Вам с просьбой рассмотреть предложенный план моей курсовой работы по цифровой экономике...",
        suggestedLength: "60-90 слов",
      },
      questions: [
        {
          id: "ru_b1_1",
          category: "Виды глаголов: Совершенный и несовершенный",
          question:
            "Студент долго готовился к докладу и наконец успешно ______ все экзаменационные тесты.",
          options: [
            { key: "A", text: "сдавал" },
            { key: "B", text: "сдал" },
            { key: "C", text: "сдаёт" },
            { key: "D", text: "будет сдавать" },
          ],
          correctKey: "B",
          explanation:
            "Слово 'наконец' подчеркивает завершенность и результативность действия, поэтому совершенный вид 'сдал'.",
        },
        {
          id: "ru_b1_2",
          category: "Причастные обороты",
          question:
            "Книга, ______ молодым исследователем, вызвала живой интерес у академического сообщества.",
          options: [
            { key: "A", text: "написанная" },
            { key: "B", text: "написанный" },
            { key: "C", text: "написавшую" },
            { key: "D", text: "написав" },
          ],
          correctKey: "A",
          explanation:
            "Слово 'книга' женского рода единственного числа именительного падежа, согласуется с 'написанная'.",
        },
        {
          id: "ru_b1_3",
          category: "Союзы и сложноподчиненные предложения",
          question:
            "Мы решили остаться в лаборатории до позднего вечера, ______ завершить калибровку приборов.",
          options: [
            { key: "A", text: "что" },
            { key: "B", text: "чтобы" },
            { key: "C", text: "потому что" },
            { key: "D", text: "хотя" },
          ],
          correctKey: "B",
          explanation:
            "Придаточное цели требует союза 'чтобы' с инфинитивом глагола ('чтобы завершить').",
        },
        {
          id: "ru_b1_4",
          category: "Управление глаголов",
          question: "Комиссия обратила особое внимание ______ точность статистических расчетов.",
          options: [
            { key: "A", text: "на" },
            { key: "B", text: "за" },
            { key: "C", text: "к" },
            { key: "D", text: "в" },
          ],
          correctKey: "A",
          explanation:
            "Устойчивое глагольное управление: обратить внимание (на что?) 'на точность'.",
        },
        {
          id: "ru_b1_5",
          category: "Чтение: Анализ научной статьи",
          question:
            "Текст: 'Несмотря на рост инвестиций в зеленую энергетику, зависимость промышленности от традиционного топлива снижается медленно.' — Какова главная мысль?",
          options: [
            { key: "A", text: "Зеленая энергетика полностью вытеснила уголь и нефть." },
            { key: "B", text: "Переход промышленности на эко-топливо пока остается сдержанным." },
            { key: "C", text: "Инвестиции в энергетику были прекращены." },
            { key: "D", text: "Традиционное топливо стало дешевле зеленого." },
          ],
          correctKey: "B",
          explanation:
            "'Снижается медленно' подтверждает, что трансформация промышленного сектора идет постепенно и сдержанно.",
        },
      ],
    },
    {
      id: "B2",
      name: "B2 • Yuqori o'rta (Второй сертификационный)",
      shortName: "B2",
      badge: "B2 • Upper-Int",
      group: "cefr",
      description:
        "Официально-деловой и научный стиль, деепричастия, фразеологизмы и сложное управление.",
      writingPrompt: {
        topic: "Заявление или докладная записка",
        instructions:
          "Напишите заявление ректорату с просьбой разрешить участие в международной научной конференции (80-120 слов).",
        placeholder:
          "Прошу Вас командировать меня для участия в международном симпозиуме молодых ученых с представлением устного доклада...",
        suggestedLength: "80-120 слов",
      },
      questions: [
        {
          id: "ru_b2_1",
          category: "Грамматика: Предложно-падежное управление",
          question:
            "В соответствии ______ новыми академическими стандартами, все дипломные работы проходят обязательную проверку.",
          options: [
            { key: "A", text: "с" },
            { key: "B", text: "по" },
            { key: "C", text: "к" },
            { key: "D", text: "для" },
          ],
          correctKey: "A",
          explanation: "Канцелярско-деловой оборот: 'в соответствии с' + творительный падеж.",
        },
        {
          id: "ru_b2_2",
          category: "Деепричастные обороты и синтаксис",
          question:
            "Научный руководитель завершил консультацию, подробно ______ на вопросах методологии исследования.",
          options: [
            { key: "A", text: "останавливался" },
            { key: "B", text: "остановившийся" },
            { key: "C", text: "остановившись" },
            { key: "D", text: "останавливая" },
          ],
          correctKey: "C",
          explanation:
            "Деепричастие совершенного вида 'остановившись' обозначает добавочное законченное действие.",
        },
        {
          id: "ru_b2_3",
          category: "Сложноподчиненные предложения времени",
          question:
            "Аттестационная комиссия утвердила тему исследования только после того, ______ соискатель предоставил развернутый план.",
          options: [
            { key: "A", text: "когда" },
            { key: "B", text: "как" },
            { key: "C", text: "пока" },
            { key: "D", text: "чтобы" },
          ],
          correctKey: "B",
          explanation: "Нормативный книжный временной союз: 'после того, как'.",
        },
        {
          id: "ru_b2_4",
          category: "Лексическая сочетаемость (Научный стиль)",
          question:
            "Применение современных аналитических алгоритмов позволило исследовательской группе ______ качественно новых результатов.",
          options: [
            { key: "A", text: "добиться" },
            { key: "B", text: "одержать" },
            { key: "C", text: "повысить" },
            { key: "D", text: "совершить" },
          ],
          correctKey: "A",
          explanation:
            "В русском научном стиле нормативна лексическая связь: 'добиться результатов' (чего? - родительный падеж).",
        },
        {
          id: "ru_b2_5",
          category: "Официально-деловой стиль речи",
          question:
            "Прошу Вас ______ мне академический отпуск сроком на один семестр в связи с исследовательской стажировкой.",
          options: [
            { key: "A", text: "выдать" },
            { key: "B", text: "позволить" },
            { key: "C", text: "предоставить" },
            { key: "D", text: "уступить" },
          ],
          correctKey: "C",
          explanation:
            "В официальных заявлениях отпуск, жилье или грант 'предоставляют' ('предоставить отпуск').",
        },
      ],
    },
    {
      id: "C1",
      name: "C1 • Ilg'or daraja (Третий сертификационный)",
      shortName: "C1",
      badge: "C1 • Advanced",
      group: "cefr",
      description:
        "Стилистическая синонимия, экспрессивный синтаксис, фразеология и критика текста.",
      writingPrompt: {
        topic: "Рецензия на научную статью или монографию",
        instructions:
          "Напишите критический отзыв на актуальную исследовательскую проблему вашей специальности (100-140 слов).",
        placeholder:
          "Рецензируемая работа представляет несомненный теоретический интерес благодаря инновационному подходу автора к классификации...",
        suggestedLength: "100-140 слов",
      },
      questions: [
        {
          id: "ru_c1_1",
          category: "Стилистика: Синонимия предлогов",
          question:
            "______ резкого падения курса национальной валюты совет директоров пересмотрел инвестиционную политику.",
          options: [
            { key: "A", text: "Ввиду" },
            { key: "B", text: "Имея в виду" },
            { key: "C", text: "В виде" },
            { key: "D", text: "Взглядом на" },
          ],
          correctKey: "A",
          explanation:
            "Производный причинный предлог делового стиля пишется слитно: 'Ввиду' (по причине).",
        },
        {
          id: "ru_c1_2",
          category: "Фразеология и метафоричность",
          question:
            "Попытки руководства сгладить разногласия между филиалами потерпели фиаско, и переговоры зашли в ______.",
          options: [
            { key: "A", text: "тупик" },
            { key: "B", text: "угол" },
            { key: "C", text: "овраг" },
            { key: "D", text: "дно" },
          ],
          correctKey: "A",
          explanation:
            "Устойчивый фразеологизм: 'зайти в тупик' (оказаться в безвыходном положении).",
        },
        {
          id: "ru_c1_3",
          category: "Сложный синтаксис: Обособление",
          question:
            "Вопреки ожиданиям скептиков, проект был завершен досрочно, ______ доказало высокую слаженность команды.",
          options: [
            { key: "A", text: "что" },
            { key: "B", text: "который" },
            { key: "C", text: "каковой" },
            { key: "D", text: "чем" },
          ],
          correctKey: "A",
          explanation:
            "Присоединительное придаточное, относящееся ко всей главной части целиком, присоединяется союзом 'что'.",
        },
        {
          id: "ru_c1_4",
          category: "Лексическая тонкость: Паронимы",
          question:
            "Экспертная комиссия отметила исключительную ______ и точность формулировок в диссертации.",
          options: [
            { key: "A", text: "лаконичность" },
            { key: "B", text: "лаконизмность" },
            { key: "C", text: "малословность" },
            { key: "D", text: "скупость" },
          ],
          correctKey: "A",
          explanation:
            "В литературном научном контексте о кратком и емком выражении мысли говорят 'лаконичность'.",
        },
        {
          id: "ru_c1_5",
          category: "Интерпретация философско-научного текста",
          question:
            "Цитата: 'Гипотеза утрачивает эвристическую ценность, когда обрастает чрезмерным числом ad-hoc допущений.' — Что это значит?",
          options: [
            { key: "A", text: "Теория становится сильнее при введении частных оговорок." },
            {
              key: "B",
              text: "Необходимость постоянных искусственных заплаток лишает гипотезу научной продуктивности.",
            },
            { key: "C", text: "Эвристика не применима к естественным наукам." },
            { key: "D", text: "Допущения полностью заменяют факты." },
          ],
          correctKey: "B",
          explanation:
            "Потеря эвристической ценности из-за частных подгонок (ad-hoc) означает утрату продуктивности теории.",
        },
      ],
    },
    {
      id: "C2",
      name: "C2 • Mukammal daraja (Четвертый сертификационный)",
      shortName: "C2",
      badge: "C2 • Proficiency",
      group: "cefr",
      description:
        "Свободное владение на уровне носителя языка с ученым званием, тонкая ирония и филологический анализ.",
      writingPrompt: {
        topic: "Эссе-рассуждение: Язык как зеркало цивилизационных сдвигов",
        instructions:
          "Проанализируйте влияние цифровизации на синтаксический строй современного русского литературного языка (120-160 слов).",
        placeholder:
          "Трансформация речевой стилистики в эпоху мгновенных мессенджеров неизбежно влечет компрессию синтаксических структур...",
        suggestedLength: "120-160 слов",
      },
      questions: [
        {
          id: "ru_c2_1",
          category: "Редкие синтаксические конструкции",
          question:
            "Сколько бы оппоненты ни силились дискредитировать методологию автора, фактологическая база осталась ______.",
          options: [
            { key: "A", text: "непоколебимой" },
            { key: "B", text: "неколеблемой" },
            { key: "C", text: "непоколебима" },
            { key: "D", text: "безколебательной" },
          ],
          correctKey: "A",
          explanation:
            "Конструкция глагола-связки 'остаться' с творительным падежом качественного прилагательного: 'осталась непоколебимой'.",
        },
        {
          id: "ru_c2_2",
          category: "Архаизмы и высокая книжная лексика",
          question: "В его риторике сквозило откровенное ______ к нормам академической этики.",
          options: [
            { key: "A", text: "пренебрежение" },
            { key: "B", text: "презревание" },
            { key: "C", text: "небрежничество" },
            { key: "D", text: "обособление" },
          ],
          correctKey: "A",
          explanation: "Высокий книжный стиль требует слова 'пренебрежение' (к чему?).",
        },
        {
          id: "ru_c2_3",
          category: "Парцелляция и фигура речи",
          question:
            "Автор намеренно дробит сложную мысль на лаконичные фразы. И делает это мастерски. Какой стилистический прием использован?",
          options: [
            { key: "A", text: "Парцелляция" },
            { key: "B", text: "Хиазм" },
            { key: "C", text: "Оксюморон" },
            { key: "D", text: "Анафора" },
          ],
          correctKey: "A",
          explanation:
            "Членение единой синтаксической структуры на самостоятельные неполные предложения называется парцелляцией.",
        },
        {
          id: "ru_c2_4",
          category: "Нормы управления в сложных оборотах",
          question:
            "Ректорат выразил глубокую признательность меценату, благодаря щедрости ______ университет открыл новый исследовательский кампус.",
          options: [
            { key: "A", text: "которого" },
            { key: "B", text: "которому" },
            { key: "C", text: "чей" },
            { key: "D", text: "о ком" },
          ],
          correctKey: "A",
          explanation:
            "'Благодаря щедрости' (кого?) - требует родительного падежа относительного местоимения: 'которого'.",
        },
        {
          id: "ru_c2_5",
          category: "Герменевтика и глубокий подтекст",
          question:
            "Фрагмент: 'Апология традиционализма в эпоху конвергентных технологий выглядит не столько спасительным якорем, сколько симулякром утраченной устойчивости.' — Позиция автора:",
          options: [
            { key: "A", text: "Безоговорочно поддерживает архаические устои." },
            {
              key: "B",
              text: "Считает попытки держаться за прошлое иллюзорной имитацией надежности.",
            },
            { key: "C", text: "Требует полного уничтожения современных технологий." },
            { key: "D", text: "Отрицает существование традиций." },
          ],
          correctKey: "B",
          explanation:
            "Слово 'симулякр' означает иллюзорную копию без оригинала, а автор считает это иллюзией устойчивости.",
        },
      ],
    },
    {
      id: "TRKI-ELEM",
      name: "ТРКИ-Элементарный (ТЭУ • A1)",
      shortName: "ТРКИ-Элем",
      badge: "ТЭУ • A1",
      group: "trki",
      description:
        "Rossiya OTMlariga kirish oldi tayyorgarlik kursi va elementar muloqot mezonlari.",
      writingPrompt: {
        topic: "Мой распорядок дня в университете",
        instructions:
          "Напишите короткую заметку (3-5 предложений) о вашем дне: когда вы встаете, какие предметы изучаете и что делаете вечером.",
        placeholder:
          "Я просыпаюсь в 7 часов утра. В 9:00 у меня начинаются занятия в университете. Днем я обедаю с друзьями...",
        suggestedLength: "35-50 слов",
      },
      questions: [
        {
          id: "ru_teu_1",
          category: "Падежная система: Винительный неодушевленный",
          question: "Вчера в книжном магазине студент купил новый ______.",
          options: [
            { key: "A", text: "словарь" },
            { key: "B", text: "словарю" },
            { key: "C", text: "словарём" },
            { key: "D", text: "о словаре" },
          ],
          correctKey: "A",
          explanation:
            "Неодушевленные существительные мужского рода в винительном падеже сохраняют форму именительного падежа: 'купил словарь'.",
        },
        {
          id: "ru_teu_2",
          category: "Предложный падеж места",
          question: "Мой старший брат успешно учится ______ в Москве.",
          options: [
            { key: "A", text: "университет" },
            { key: "B", text: "университету" },
            { key: "C", text: "в университете" },
            { key: "D", text: "университетом" },
          ],
          correctKey: "C",
          explanation:
            "Вопрос 'где?' требует предлога 'в' и предложного падежа существительного: 'в университете'.",
        },
        {
          id: "ru_teu_3",
          category: "Спряжение глаголов в настоящем времени",
          question: "Каждый вечер мы с одногруппниками ______ домашнее задание.",
          options: [
            { key: "A", text: "делаем" },
            { key: "B", text: "делает" },
            { key: "C", text: "делают" },
            { key: "D", text: "делать" },
          ],
          correctKey: "A",
          explanation:
            "Местоимение 'мы' согласуется с формой глагола первого лица множественного числа: 'делаем'.",
        },
        {
          id: "ru_teu_4",
          category: "Согласование числительных с существительными",
          question: "В нашей языковой группе учатся четыре ______.",
          options: [
            { key: "A", text: "студент" },
            { key: "B", text: "студента" },
            { key: "C", text: "студентов" },
            { key: "D", text: "студентах" },
          ],
          correctKey: "B",
          explanation:
            "После числительных два, три, четыре существительное ставится в родительный падеж единственного числа: 'четыре студента'.",
        },
        {
          id: "ru_teu_5",
          category: "Понимание короткого текста / объявления",
          question:
            "Объявление в аэропорту: 'Посадка на рейс Ташкент — Санкт-Петербург начинается у выхода №4 в 15:40.' — Какая информация точна?",
          options: [
            { key: "A", text: "Пассажирам необходимо подойти к выходу №4 в указанное время." },
            { key: "B", text: "Рейс отменен из-за погодных условий." },
            { key: "C", text: "Посадка проходит у выхода №15." },
            { key: "D", text: "Самолет уже приземлился в пункте назначения." },
          ],
          correctKey: "A",
          explanation: "Объявление информирует пассажиров о времени и номере выхода на посадку.",
        },
      ],
    },
    {
      id: "TRKI-BASE",
      name: "ТРКИ-Базовый (ТБУ • A2)",
      shortName: "ТРКИ-База",
      badge: "ТБУ • A2",
      group: "trki",
      description: "Ijtimoiy-madaniy muloqot, ko'chmas fe'llar va xalqaro talaba maqomi sinovi.",
      writingPrompt: {
        topic: "Письмо другу о студенческой жизни",
        instructions:
          "Напишите другу письмо (4-6 предложений) о том, как проходят ваши лекции и практические занятия в университете.",
        placeholder:
          "Привет, Рустам! Учеба в университете очень интересная. Наш преподаватель по программированию объясняет сложные темы просто...",
        suggestedLength: "50-70 слов",
      },
      questions: [
        {
          id: "ru_tbu_1",
          category: "Родительный падеж разносклоняемых существительных",
          question: "К концу учебной недели у студентов почти не остается свободного ______.",
          options: [
            { key: "A", text: "время" },
            { key: "B", text: "времени" },
            { key: "C", text: "временем" },
            { key: "D", text: "временищу" },
          ],
          correctKey: "B",
          explanation:
            "Слово 'время' в родительном падеже имеет форму 'времени' (нет свободного времени).",
        },
        {
          id: "ru_tbu_2",
          category: "Глаголы движения без приставок (разнонаправленные)",
          question: "Каждое лето студенты факультета биологии ______ в горы на полевую практику.",
          options: [
            { key: "A", text: "ездят" },
            { key: "B", text: "едут" },
            { key: "C", text: "поехали" },
            { key: "D", text: "съездят" },
          ],
          correctKey: "A",
          explanation:
            "Регулярное повторяющееся разнонаправленное движение обозначается глаголом 'ездят'.",
        },
        {
          id: "ru_tbu_3",
          category: "Дательный падеж возраста",
          question: "В октябре месяце нашему научному клубу ______ ровно три года.",
          options: [
            { key: "A", text: "исполнится" },
            { key: "B", text: "исполнились" },
            { key: "C", text: "исполнять" },
            { key: "D", text: "исполнился" },
          ],
          correctKey: "A",
          explanation: "Конструкция возраста с будущим временем: клубу исполнится три года.",
        },
        {
          id: "ru_tbu_4",
          category: "Творительный падеж профессии",
          question: "После защиты магистерской диссертации Наргиза планирует стать ______.",
          options: [
            { key: "A", text: "переводчица" },
            { key: "B", text: "переводчицы" },
            { key: "C", text: "переводчицей" },
            { key: "D", text: "о переводчице" },
          ],
          correctKey: "C",
          explanation: "Глагол 'стать' требует творительного падежа: стать кем? 'переводчицей'.",
        },
        {
          id: "ru_tbu_5",
          category: "Чтение служебного сообщения",
          question:
            "Записка деканата: 'Студенты, не сдавшие отчеты по летней практике до 20 сентября, не допускаются к осенней сессии.' — Каково требование?",
          options: [
            { key: "A", text: "Сдать отчет вовремя во избежание недопуска к экзаменам." },
            { key: "B", text: "Летняя практика отменяется." },
            { key: "C", text: "Осенняя сессия переносится на декабрь." },
            { key: "D", text: "Отчеты можно не писать." },
          ],
          correctKey: "A",
          explanation:
            "Записка ясно предписывает обязательную сдачу отчета до 20 сентября для допуска к сессии.",
        },
      ],
    },
    {
      id: "TRKI-1",
      name: "ТРКИ-1 (TORFL-I • B1 Bakalavriat)",
      shortName: "ТРКИ-1",
      badge: "ТРКИ-I • B1",
      group: "trki",
      description:
        "Rossiya OTMlari bakalavriatiga kirish uchun xalqaro standart sertifikat sinovi.",
      writingPrompt: {
        topic: "Заявление о прохождении практики",
        instructions:
          "Напишите официальное заявление декану факультета с просьбой направить вас на практику в IT-компанию (70-100 слов).",
        placeholder:
          "Декану факультета информационных технологий. Прошу направить меня для прохождения производственной практики в компанию...",
        suggestedLength: "70-100 слов",
      },
      questions: [
        {
          id: "ru_trki1_1",
          category: "Виды глаголов: Процесс и результат",
          question:
            "Лабораторная группа три часа ______ алгоритм, но окончательный код написала только к вечеру.",
          options: [
            { key: "A", text: "тестировала" },
            { key: "B", text: "протестировала" },
            { key: "C", text: "протестирует" },
            { key: "D", text: "будет тестировать" },
          ],
          correctKey: "A",
          explanation:
            "Указание длительности процесса ('три часа') требует несовершенного вида: 'тестировала'.",
        },
        {
          id: "ru_trki1_2",
          category: "Страдательные причастия прошедшего времени",
          question:
            "Научный доклад, ______ молодым исследователем на конференции, вызвал оживленную дискуссию.",
          options: [
            { key: "A", text: "представленный" },
            { key: "B", text: "представивший" },
            { key: "C", text: "представляющий" },
            { key: "D", text: "представив" },
          ],
          correctKey: "A",
          explanation:
            "Слово 'доклад' мужского рода неодушевленное именительного падежа согласуется с 'представленный'.",
        },
        {
          id: "ru_trki1_3",
          category: "Уступительные союзы и обороты",
          question:
            "______ плохие погодные условия в аэропорту вылета, рейс прибыл с минимальным опозданием.",
          options: [
            { key: "A", text: "Несмотря на" },
            { key: "B", text: "Вследствие" },
            { key: "C", text: "Благодаря" },
            { key: "D", text: "Ввиду того" },
          ],
          correctKey: "A",
          explanation:
            "Уступительный предлог 'Несмотря на' выражает действие вопреки препятствующим обстоятельствам.",
        },
        {
          id: "ru_trki1_4",
          category: "Управление глаголов речи и мысли",
          question:
            "Автор монографии подробно остановился ______ ключевых факторах экономического роста.",
          options: [
            { key: "A", text: "на" },
            { key: "B", text: "в" },
            { key: "C", text: "о" },
            { key: "D", text: "к" },
          ],
          correctKey: "A",
          explanation: "Устойчивое академическое управление: остановиться (на чем?) 'на факторах'.",
        },
        {
          id: "ru_trki1_5",
          category: "Чтение: Публицистический текст",
          question:
            "Статья: 'Цифровизация библиотечных фондов сделала редкие манускрипты доступными для сотен тысяч ученых по всему миру.' — Каков итог цифровизации?",
          options: [
            {
              key: "A",
              text: "Расширился всемирный научный доступ к ценным историческим источникам.",
            },
            { key: "B", text: "Библиотеки прекратили выдачу печатных книг." },
            { key: "C", text: "Манускрипты были утеряны в ходе сканирования." },
            { key: "D", text: "Число ученых резко сократилось." },
          ],
          correctKey: "A",
          explanation: "Ключевая мысль: обеспечение широкого глобального доступа к редким фондам.",
        },
      ],
    },
    {
      id: "TRKI-2",
      name: "ТРКИ-2 (TORFL-II • B2 Magistratura)",
      shortName: "ТРКИ-2",
      badge: "ТРКИ-II • B2",
      group: "trki",
      description: "Magistratura va professional daraja uchun rasmiy ilmiy hamda tahliliy nutq.",
      writingPrompt: {
        topic: "Академическое эссе: Роль нейросетей в высшем образовании",
        instructions:
          "Оцените плюсы и риски применения генеративного ИИ в процессе подготовки студенческих научных работ (90-130 слов).",
        placeholder:
          "Интеграция генеративных языковых моделей в академическую сферу открывает колоссальные горизонты для ускорения аналитических процессов...",
        suggestedLength: "90-130 слов",
      },
      questions: [
        {
          id: "ru_trki2_1",
          category: "Деепричастные конструкции в научном стиле",
          question:
            "Внимательно ______ экспериментальные данные, исследовательская группа подтвердила исходную гипотезу.",
          options: [
            { key: "A", text: "сопоставив" },
            { key: "B", text: "сопоставляемый" },
            { key: "C", text: "сопоставивший" },
            { key: "D", text: "сопоставить" },
          ],
          correctKey: "A",
          explanation:
            "Деепричастие совершенного вида 'сопоставив' выражает законченное добавочное действие перед сказуемым.",
        },
        {
          id: "ru_trki2_2",
          category: "Официально-деловой синтаксис",
          question:
            "Настоящий регламент вступает в юридическую силу с момента его ______ уполномоченным органом.",
          options: [
            { key: "A", text: "утверждения" },
            { key: "B", text: "утвердить" },
            { key: "C", text: "утверждающий" },
            { key: "D", text: "утверждаемо" },
          ],
          correctKey: "A",
          explanation:
            "Конструкция 'с момента' требует отглагольного существительного в родительном падеже: 'утверждения'.",
        },
        {
          id: "ru_trki2_3",
          category: "Сложные союзы причины",
          question:
            "Внедрение автоматизированной платформы признано целесообразным, ______ снижает вероятность человеческого фактора.",
          options: [
            { key: "A", text: "поскольку" },
            { key: "B", text: "дабы" },
            { key: "C", text: "ежели" },
            { key: "D", text: "будто" },
          ],
          correctKey: "A",
          explanation: "Нейтральный научный причинный союз: 'поскольку'.",
        },
        {
          id: "ru_trki2_4",
          category: "Лексическая сочетаемость научного стиля",
          question:
            "Стартап смог привлечь инвестиции благодаря тому, что доказал свою коммерческую ______.",
          options: [
            { key: "A", text: "состоятельность" },
            { key: "B", text: "состояние" },
            { key: "C", text: "состоятельносться" },
            { key: "D", text: "статность" },
          ],
          correctKey: "A",
          explanation:
            "Устойчивый экономический термин: 'коммерческая состоятельность' (жизнеспособность проекта).",
        },
        {
          id: "ru_trki2_5",
          category: "Анализ научной аргументации",
          question:
            "Цитата: 'Методологическая ограниченность ранних моделей заключалась в игнорировании нелинейных взаимосвязей.' — В чем состоял недочет?",
          options: [
            { key: "A", text: "В пренебрежении сложными многофакторными зависимостями." },
            { key: "B", text: "В чрезмерном использовании нелинейных уравнений." },
            { key: "C", text: "В полном отсутствии практических расчетов." },
            { key: "D", text: "В отказе от математического аппарата." },
          ],
          correctKey: "A",
          explanation:
            "Игнорирование нелинейных связей означает пренебрежение сложными комплексными факторами.",
        },
      ],
    },
  ],
};

export const TURKISH_MOCK_DATA: LanguageMockTestData = {
  code: "TR",
  title: "Turk tili Mock Test",
  nativeTitle: "Türkçe Yeterlilik ve Seviye Tespit Sınavı (TÖMER & CEFR)",
  flag: "🇹🇷",
  standard: "TÖMER & Yunus Emre Enstitüsü",
  defaultLevelId: "B2",
  levels: [
    {
      id: "A1",
      name: "A1 • Başlangıç (Beginner)",
      shortName: "A1",
      badge: "A1 • Beginner",
      group: "cefr",
      description: "Tanışma cümleleri, bulunma ve ayrılma ekleri, şimdiki zaman (-iyor).",
      writingPrompt: {
        topic: "Kendini tanıtma ve günlük hayat",
        instructions:
          "O'zingiz haqingizda 3-4 jumla turkcha yozing (ismingiz, shahringiz, nima qilasiz).",
        placeholder:
          "Merhaba! Benim adım Timur. Ben Taşkent'te yaşıyorum. Üniversitede okuyorum ve Türkçe öğreniyorum...",
        suggestedLength: "30-50 kelime",
      },
      questions: [
        {
          id: "tr_a1_1",
          category: "Şimdiki Zaman Çekimi (-iyor)",
          question: "Biz her sabah üniversite kütüphanesinde ders ______.",
          options: [
            { key: "A", text: "çalışıyorum" },
            { key: "B", text: "çalışıyoruz" },
            { key: "C", text: "çalışıyorlar" },
            { key: "D", text: "çalışırsın" },
          ],
          correctKey: "B",
          explanation:
            "'Biz' ko'plik shaxs olmoshi 1-shaxs ko'plik qo'shimchasi '-uz' bilan mos keladi: 'çalışıyoruz'.",
        },
        {
          id: "tr_a1_2",
          category: "İsim Tamlamaları ve İyelik",
          question: "Bu benim yeni Türkçe ______.",
          options: [
            { key: "A", text: "kitap" },
            { key: "B", text: "kitabım" },
            { key: "C", text: "kitapta" },
            { key: "D", text: "kitaptan" },
          ],
          correctKey: "B",
          explanation:
            "'Benim' egalik olmoshi bilan 'kitabım' (mening kitobim) shakli ishlatiladi (p -> b tovush o'zgarishi).",
        },
        {
          id: "tr_a1_3",
          category: "Bulunma Hâli Eki (-de / -da)",
          question: "Öğrenciler şu anda amfi salonun______ seminer dinliyorlar.",
          options: [
            { key: "A", text: "-da" },
            { key: "B", text: "-dan" },
            { key: "C", text: "-a" },
            { key: "D", text: "-ı" },
          ],
          correctKey: "A",
          explanation:
            "Qayerda? so'rog'iga javob beruvchi o'rin-payt kelishigi qo'shimchasi: 'salonunda'.",
        },
        {
          id: "tr_a1_4",
          category: "Temel Kelime Bilgisi",
          question: "Sabah uyandığımızda insanlara nazikçe ne söyleriz?",
          options: [
            { key: "A", text: "İyi geceler" },
            { key: "B", text: "Günaydın" },
            { key: "C", text: "Görüşürüz" },
            { key: "D", text: "Özür dilerim" },
          ],
          correctKey: "B",
          explanation: "Ertalab salomlashish uchun 'Günaydın' (Xayrli tong) so'zi aytiladi.",
        },
        {
          id: "tr_a1_5",
          category: "Okuduğunu Anlama: Kısa Duyuru",
          question:
            "Duyuru: 'Yurt kantini cuma günleri saat 18:00'e kadar açıktır.' — Aşağıdakilerden hangisi doğrudur?",
          options: [
            { key: "A", text: "Kantin cuma günü tamamen kapalıdır." },
            { key: "B", text: "Cuma günü saat 17:00'de kantinden alışveriş yapılabilir." },
            { key: "C", text: "Kantin sadece sabahları hizmet verir." },
            { key: "D", text: "Kantin gece yarısına kadar açıktır." },
          ],
          correctKey: "B",
          explanation:
            "Oshxona soat 18:00 gacha ochiq bo'lsa, 17:00 da bemalol xarid qilish mumkin.",
        },
      ],
    },
    {
      id: "A2",
      name: "A2 • Temel Düzey (Elementary)",
      shortName: "A2",
      badge: "A2 • Elementary",
      group: "cefr",
      description:
        "Geçmiş zamanlar (-di, -miş), gelecek zaman (-ecek), yönelme ve karşılaştırma ekleri.",
      writingPrompt: {
        topic: "Geçen tatilde veya hafta sonu yaptıklarınız",
        instructions: "O'tgan ta'tilda nimalar qilganingiz haqida 4-6 ta turkcha jumla yozing.",
        placeholder:
          "Geçtiğimiz yaz tatilinde arkadaşlarımla birlikte Antalya'ya gittik. Deniz kenarında dinlendik ve tarihi yerleri gezdik...",
        suggestedLength: "50-80 kelime",
      },
      questions: [
        {
          id: "tr_a2_1",
          category: "Görülen Geçmiş Zaman (-di)",
          question: "Dün akşam rektörlük binasında düzenlenen bilimsel konferansa biz de ______.",
          options: [
            { key: "A", text: "katıldık" },
            { key: "B", text: "katıldım" },
            { key: "C", text: "katılıyor" },
            { key: "D", text: "katılacak" },
          ],
          correctKey: "A",
          explanation: "'Dün akşam biz...' o'tgan zamon 1-shaxs ko'plik shakli: 'katıldık'.",
        },
        {
          id: "tr_a2_2",
          category: "Gelecek Zaman (-ecek / -acak)",
          question: "Haftaya pazartesi günü bütünleme sınav sonuçları resmî sitede ______.",
          options: [
            { key: "A", text: "açıklandı" },
            { key: "B", text: "açıklanacak" },
            { key: "C", text: "açıklanıyor" },
            { key: "D", text: "açıklanmış" },
          ],
          correctKey: "B",
          explanation:
            "'Haftaya pazartesi' kelasi zamonni ifodalaydi, shuning uchun '-acak' qo'shimchasi: 'açıklanacak'.",
        },
        {
          id: "tr_a2_3",
          category: "Karşılaştırma Eki (Daha / En)",
          question: "Bu kütüphane, merkez kampüsteki diğer kütüphaneden çok ______ sessiz.",
          options: [
            { key: "A", text: "en" },
            { key: "B", text: "daha" },
            { key: "C", text: "kadar" },
            { key: "D", text: "gibi" },
          ],
          correctKey: "B",
          explanation: "Ikki ob'ektni qiyoslashda 'daha' yuklamasi ishlatiladi: 'çok daha sessiz'.",
        },
        {
          id: "tr_a2_4",
          category: "Zaman ve Durum Edatları",
          question: "Doktora tezimi teslim etmek ______ Ankara'ya gitmem gerekiyor.",
          options: [
            { key: "A", text: "için" },
            { key: "B", text: "çünkü" },
            { key: "C", text: "rağmen" },
            { key: "D", text: "dolayı" },
          ],
          correctKey: "A",
          explanation:
            "Maqsadni bildiruvchi 'uchun' bog'lovchisi turk tilida 'için' deb yoziladi: 'teslim etmek için'.",
        },
        {
          id: "tr_a2_5",
          category: "Metin İnceleme: E-posta",
          question:
            "E-posta: 'Sayın bursiyer, evraklarınızın eksik olduğu tespit edilmiştir. Lütfen 3 gün içinde öğrenci işlerine iletiniz.' — Ne talep edilmektedir?",
          options: [
            { key: "A", text: "Bursun iptal edildiği." },
            { key: "B", text: "Eksik belgelerin 3 gün zarfında teslim edilmesi." },
            { key: "C", text: "Yeni bir sınava girilmesi." },
            { key: "D", text: "Üniversiteden kaydın silinmesi." },
          ],
          correctKey: "B",
          explanation:
            "Maktubda yetishmayotgan hujjatlarni 3 kun ichida topshirish talab qilingan.",
        },
      ],
    },
    {
      id: "B1",
      name: "B1 • Orta Düzey (Intermediate)",
      shortName: "B1",
      badge: "B1 • Intermediate",
      group: "cefr",
      description:
        "Sıfat-fiiller (-an, -dık), şart kipi (-se/-sa), sebep-sonuç bağlaçları ve resmiyet.",
      writingPrompt: {
        topic: "Türkiye Bursları ve Üniversite Eğitimi Hedefi",
        instructions:
          "Nega Turkiya universitetlarida ta'lim olmoqchisiz va bu sizning karyerangizga qanday hissa qo'shadi? (70-100 so'z).",
        placeholder:
          "Türkiye'deki prestijli üniversitelerde lisansüstü eğitim almak, akademik vizyonumu genişletmek adına büyük bir dönüm noktası olacaktır...",
        suggestedLength: "70-100 kelime",
      },
      questions: [
        {
          id: "tr_b1_1",
          category: "Sıfat-Fiil Ekleri (-an / -en)",
          question:
            "Yapay zekâ alanında çığır açıcı çalışmalar ______ bilim insanları ödüllendirildi.",
          options: [
            { key: "A", text: "yapan" },
            { key: "B", text: "yapmış" },
            { key: "C", text: "yaparken" },
            { key: "D", text: "yapacak" },
          ],
          correctKey: "A",
          explanation:
            "O'zbek tilidagi '-gan' sifatdoshi vazifasini hozirgi/umumiy zamonda '-an/-en' bajaradi: 'çalışmalar yapan bilim insanları'.",
        },
        {
          id: "tr_b1_2",
          category: "Dık Sıfat-Fiili ve İyelik",
          question: "Profesörün derste anlat______ konular, final sınavının temelini oluşturuyor.",
          options: [
            { key: "A", text: "-dığı" },
            { key: "B", text: "-ması" },
            { key: "C", text: "-an" },
            { key: "D", text: "-ken" },
          ],
          correctKey: "A",
          explanation:
            "Egalik bilan birga keladigan sifatdosh: 'anlattığı konular' (tushuntirgan mavzulari).",
        },
        {
          id: "tr_b1_3",
          category: "Şart Birleşik Zamanı (-se / -sa)",
          question:
            "Eğer laboratuvardaki deney parametrelerini doğru ayarla______, beklenen sentezi elde edersiniz.",
          options: [
            { key: "A", text: "-rsanız" },
            { key: "B", text: "-yordunuz" },
            { key: "C", text: "-dınız" },
            { key: "D", text: "-malıydınız" },
          ],
          correctKey: "A",
          explanation: "Umumiy shart jumlasi: 'ayarlarsanız... elde edersiniz'.",
        },
        {
          id: "tr_b1_4",
          category: "Bağlaçlar: Sebep-Sonuç",
          question:
            "Proje bütçesi yetersiz olduğu ______, bazı saha araştırmaları ileri bir tarihe ertelendi.",
          options: [
            { key: "A", text: "için" },
            { key: "B", text: "rağmen" },
            { key: "C", text: "üzere" },
            { key: "D", text: "karşın" },
          ],
          correctKey: "A",
          explanation:
            "'-dığı için' birikmasi sabab-natija ma'nosini beradi (yetarli bo'lmaganligi sababli).",
        },
        {
          id: "tr_b1_5",
          category: "Okuma ve Çıkarım: Teknoloji",
          question:
            "Metin: 'Güneş panellerinin verimliliği son 5 yılda iki katına çıkmış olsa da, depolama bataryalarının maliyeti hâlâ yüksek kalmaktadır.' — Vurgulanan temel problem nedir?",
          options: [
            { key: "A", text: "Panellerin hiç elektrik üretmemesi." },
            { key: "B", text: "Batarya depolama masraflarının yüksekliği." },
            { key: "C", text: "Güneş ışığının yetersiz olması." },
            { key: "D", text: "Tüketicilerin teknolojiye ilgisizliği." },
          ],
          correctKey: "B",
          explanation:
            "Matnda batareya saqlash xarajatlarining yuqoriligi asosiy to'siq sifatida qayd etilgan.",
        },
      ],
    },
    {
      id: "B2",
      name: "B2 • İleri Orta (Upper-Intermediate)",
      shortName: "B2",
      badge: "B2 • Upper-Int",
      group: "cefr",
      description:
        "Zarf-fiil ekleri (-dıkça, -arak), edilgen ve ettirgen çatılar, akademik metin tahlili.",
      writingPrompt: {
        topic: "Yapay zekâ ve akademik dürüstlük",
        instructions:
          "Talabalar o'z ilmiy tadqiqotlarida AI dasturlaridan foydalanishi axloqiy me'yorlarga to'g'ri keladimi? (80-120 so'z).",
        placeholder:
          "Günümüz üniversite eğitiminde yapay zekâ teknolojilerinin entegrasyonu, akademik dürüstlük ve intihal tartışmalarını yeniden alevlendirmiştir...",
        suggestedLength: "80-120 kelime",
      },
      questions: [
        {
          id: "tr_b2_1",
          category: "Zarf-Fiil Ekleri (-dıktan sonra)",
          question:
            "Üniversitedeki tez savunmasını başarıyla tamamla______ sonra, uluslararası doktora araştırma programına kabul edildi.",
          options: [
            { key: "A", text: "-mak için" },
            { key: "B", text: "-masıyla" },
            { key: "C", text: "-dıktan" },
            { key: "D", text: "-dığı sürece" },
          ],
          correctKey: "C",
          explanation:
            "Ketma-ketlik ma'nosidagi zamon bog'lanishi: 'tamamladıktan sonra' (yakunlagandan so'ng).",
        },
        {
          id: "tr_b2_2",
          category: "Zıtlık Bağlaçları: Her ne kadar... de",
          question:
            "Geliştirilen makine öğrenmesi modeli ______ yüksek işlem gücü gerektirse de, elde edilen analiz doğruluğu beklentilerin üzerindedir.",
          options: [
            { key: "A", text: "her ne kadar" },
            { key: "B", text: "ne var ki" },
            { key: "C", text: "oysaki" },
            { key: "D", text: "halbuki" },
          ],
          correctKey: "A",
          explanation:
            "'Her ne kadar... -se de' qolipi zidlantiruvchi murakkab akademik konstruksiyadir.",
        },
        {
          id: "tr_b2_3",
          category: "İsim-Fiil ve Yüklem Uyumu",
          question:
            "Bilimsel bir makale hazırlarken intihal riskinden kaçınmak adına atıfları titizlikle düzenle______ büyük önem arz etmektedir.",
          options: [
            { key: "A", text: "-mesinin" },
            { key: "B", text: "-meye" },
            { key: "C", text: "-mekten" },
            { key: "D", text: "-mek" },
          ],
          correctKey: "D",
          explanation:
            "Gapning egasi vazifasidagi harakat nomi: 'atıfları düzenlemek büyük önem arz etmektedir'.",
        },
        {
          id: "tr_b2_4",
          category: "Kelime Bilgisi ve Akademik Bağlam",
          question:
            "Dijital kütüphane kaynaklarının yaygınlaşması, araştırmacıların bilgiye erişimini son derece ______ yönde etkilemektedir.",
          options: [
            { key: "A", text: "ters" },
            { key: "B", text: "olumlu" },
            { key: "C", text: "tarafsız" },
            { key: "D", text: "kararsız" },
          ],
          correctKey: "B",
          explanation:
            "Raqamli kutubxonalar axborot olish imkoniyatini 'olumlu' (ijobiy) tomonga rivojlantiradi.",
        },
        {
          id: "tr_b2_5",
          category: "Resmî Dilekçe ve Akademik Yazışma",
          question:
            "Burs ve konaklama başvurumun değerlendirilerek sonucun tarafıma e-posta ile bildiril______ saygılarımla arz ederim.",
          options: [
            { key: "A", text: "-mesini" },
            { key: "B", text: "-mekten" },
            { key: "C", text: "-erek" },
            { key: "D", text: "-mesi" },
          ],
          correctKey: "A",
          explanation:
            "Turk rasmiy ariza va maktublarining standart yopilish iborasi: 'bildirilmesini saygılarımla arz ederim'.",
        },
      ],
    },
    {
      id: "C1",
      name: "C1 • İleri Düzey (Advanced)",
      shortName: "C1",
      badge: "C1 • Advanced",
      group: "cefr",
      description:
        "İleri düzey akademik bağlaçlar, devrik cümleler, felsefi ve kuramsal metin çözümlemeleri.",
      writingPrompt: {
        topic: "Küreselleşme ve dil emperyalizmi",
        instructions:
          "Globallashuv sharoitida milliy tillarning boyligi va o'ziga xosligini asrab qolish bo'yicha akademik esse yozing (100-140 so'z).",
        placeholder:
          "Küreselleşme olgusu, iletişimde tek tipleşmeyi beraberinde getirirken ulusal dillerin leksik ve morfolojik özgünlüğü üzerinde aşındırıcı bir baskı oluşturmaktadır...",
        suggestedLength: "100-140 kelime",
      },
      questions: [
        {
          id: "tr_c1_1",
          category: "İleri Düzey Edat ve Bağlaçlar",
          question:
            "Sanayi devriminin getirdiği dönüşümler, toplumsal katmanlar arasındaki dengeleri kökünden sars______ kalmamış, siyasi paradigmaları da değiştirmiştir.",
          options: [
            { key: "A", text: "-makla" },
            { key: "B", text: "-masına" },
            { key: "C", text: "-madan" },
            { key: "D", text: "-ınca" },
          ],
          correctKey: "A",
          explanation:
            "'...-makla kalmayıp / kalmamış' qolipi nafaqat balki ma'nosini beruvchi C1 darajadagi sintaktik bog'lovchidir.",
        },
        {
          id: "tr_c1_2",
          category: "İleri Akademik Kelime Dağarcığı",
          question:
            "Yazarın sunduğu kuramsal çerçeve, iktisat tarihindeki geleneksel varsayımları ______ kılacak niteliktedir.",
          options: [
            { key: "A", text: "hükümsüz" },
            { key: "B", text: "sağduyulu" },
            { key: "C", text: "münferit" },
            { key: "D", text: "mütevazı" },
          ],
          correctKey: "A",
          explanation:
            "'Hükümsüz kılmak' — qonuniy kuchini yoki amal qilishini yo'qqa chiqarish, asossiz qilish demakdir.",
        },
        {
          id: "tr_c1_3",
          category: "Cümle Tamamlama ve Devrik Anlatım",
          question:
            "Söz konusu sosyolojik olgu, ancak çok disiplinli bir metodolojiyle ele alındığı ______ berrak bir biçimde aydınlatılabilir.",
          options: [
            { key: "A", text: "takdirde" },
            { key: "B", text: "hasebiyle" },
            { key: "C", text: "münasebetiyle" },
            { key: "D", text: "uğruna" },
          ],
          correctKey: "A",
          explanation:
            "'...-dığı takdirde' — agar shunday bo'lsagina, shartli ravishda ma'nosidagi akademik ifoda.",
        },
        {
          id: "tr_c1_4",
          category: "Deyimler ve Mecazi Anlam",
          question:
            "Yeni çıkan yasa tasarısı, uzun yıllardır çözülemeyen bürokratik engelleri ortadan kaldırarak sektörün önünü ______.",
          options: [
            { key: "A", text: "açmıştır" },
            { key: "B", text: "kesmiştir" },
            { key: "C", text: "tıkamıştır" },
            { key: "D", text: "bağlamıştır" },
          ],
          correctKey: "A",
          explanation:
            "'Önünü açmak' iborasi rivojlanishga yo'l ochish, imkon yaratish degan ma'noni bildiradi.",
        },
        {
          id: "tr_c1_5",
          category: "Felsefi ve Akademik Metin Yorumu",
          question:
            "Metin: 'Pozitivist bilimsellik iddiası, özneyi nesneden mutlak surette yalıtmayı hedefler; oysa kuantum fiziğindeki gözlemci etkisi bu sınırın yapaylığını tescillemiştir.' — Metnin ana tezi nedir?",
          options: [
            { key: "A", text: "Klasik pozitivizm tüm bilimlerde kusursuz şekilde geçerlidir." },
            {
              key: "B",
              text: "Gözlemci ile gözlenen arasındaki mutlak ayrım modern fizikle çürütülmüştür.",
            },
            { key: "C", text: "Deney yapan kişinin sonuçlar üzerinde hiçbir tesiri yoktur." },
            { key: "D", text: "Fizik bilimi felsefi düşünceyi tamamen terk etmiştir." },
          ],
          correctKey: "B",
          explanation:
            "Kvant fizikasidagi kuzatuvchi ta'siri (observer effect) sub'ekt va ob'ekt orasidagi sun'iy chegarani inkor etganini ko'rsatadi.",
        },
      ],
    },
    {
      id: "C2",
      name: "C2 • Yetkinlik (Proficiency)",
      shortName: "C2",
      badge: "C2 • Yetkinlik",
      group: "cefr",
      description:
        "Ana dili yetkinliği, retorik incelikler, edebi sanatlar ve derin tez savunması.",
      writingPrompt: {
        topic: "Post-hümanizm ve yapay zekânın ontolojik sınırları",
        instructions:
          "Inson ongi, sun'iy idrok va mavjudlik masalasida falsafiy-akademik tahlil bayon eting (120-160 so'z).",
        placeholder:
          "Bilişsel kapasitelerin yapay zekâ marifetiyle mekanikleştiği bir çağda, bilinç ve özne kavramlarının ontolojik sınırları...",
        suggestedLength: "120-160 kelime",
      },
      questions: [
        {
          id: "tr_c2_1",
          category: "Eski Dil Unsurları ve Yüksek Üslup",
          question:
            "Komisyon üyeleri, sunulan tezin bilimsel tutarlılığını ve metodolojik derinliğini ______ kabul etmiştir.",
          options: [
            { key: "A", text: "ittifakla" },
            { key: "B", text: "itilafça" },
            { key: "C", text: "ihtilafla" },
            { key: "D", text: "iltifatla" },
          ],
          correctKey: "A",
          explanation:
            "'İttifakla' — bir ovozdan, barcha a'zolar hamfikrlikda qabul qilganini anglatuvchi yuksak akademik ifoda.",
        },
        {
          id: "tr_c2_2",
          category: "Sentaks ve Anlatım Bozukluğu Tespiti",
          question: "Aşağıdaki cümlelerin hangisinde hiçbir anlatım veya mantık bozukluğu yoktur?",
          options: [
            {
              key: "A",
              text: "Araştırma sonuçları, beklenen hipotezleri teyit etmekle kalmamış, yeni perspektifler de kazandırmıştır.",
            },
            { key: "B", text: "Fiyatlar çok pahalı olduğu için kimse satın alamadı." },
            { key: "C", text: "Geriye dönük geçmiş anılarını bir bir hatırladı." },
            { key: "D", text: "Kuşkusuz bu çalışma belki de yılın en iyisi olabilir." },
          ],
          correctKey: "A",
          explanation:
            "A bandidagi gap mantiqiy va grammatik jihatdan benuqson tuzilgan. Qolganlarida pleonazm va noaniqlik mavjud.",
        },
        {
          id: "tr_c2_3",
          category: "Soyut Kavramlar ve Bağdaştırma",
          question:
            "Düşünürün epistemolojik yaklaşımı, hakikatin tekil bir dogma değil, çoğulcu bir ______ olduğunu savunur.",
          options: [
            { key: "A", text: "diyalektik" },
            { key: "B", text: "monolog" },
            { key: "C", text: "izolasyon" },
            { key: "D", text: "dogmatizm" },
          ],
          correctKey: "A",
          explanation:
            "Ko'p ovozli va o'zaro qarama-qarshi kuchlar sintezida rivojlanuvchi haqiqat 'diyalektik' (dialektika) deb nomlanadi.",
        },
        {
          id: "tr_c2_4",
          category: "İncelikli Zarf ve Pekiştirme",
          question:
            "Gözlemlenen atmosferik anomali, laboratuvar simülasyonlarıyla ______ uyuşmaktadır.",
          options: [
            { key: "A", text: "birebir" },
            { key: "B", text: "bir bir" },
            { key: "C", text: "bire bir" },
            { key: "D", text: "birbiri" },
          ],
          correctKey: "A",
          explanation:
            "Aynan mos kelish ma'nosidagi zarf qo'shib yoziladi: 'birebir uyuşmaktadır'.",
        },
        {
          id: "tr_c2_5",
          category: "Edebi ve Hermeneotik Metin Çözümlemesi",
          question:
            "Alıntı: 'Hakikati salt rasyonel kalıplara hapsetmek, varlığın şiirsel tınısını boğmaktan gayrı bir netice doğurmaz.' — Yazarın eleştirdiği durum:",
          options: [
            {
              key: "A",
              text: "Varlığın ve hakikatin sadece katı mantık ve pozitivizmle sınırlandırılması.",
            },
            { key: "B", text: "Şiir ve sanatın gereksiz görülmesi." },
            { key: "C", text: "Akademik makalelerin uzun yazılması." },
            { key: "D", text: "Bilim insanlarının yeterince felsefe bilmemesi." },
          ],
          correctKey: "A",
          explanation:
            "Muallif haqiqatni faqat quruq mantiq qoliplariga qamab qo'yish (haddi ortiq ratsionalizm) mavjudlik go'zalligini yo'q qilishini tanqid qilmoqda.",
        },
      ],
    },
    {
      id: "TOMER-BASLANGIC",
      name: "TÖMER Başlangıç (Temel İletişim • A1/A2)",
      shortName: "TÖMER Başl.",
      badge: "TÖMER A1-A2",
      group: "tomer",
      description:
        "Yunus Emre va TÖMER institutining asosiy boshlang'ich muloqot va kundalik turk tili sinovi.",
      writingPrompt: {
        topic: "Kendinizi ve ailenizi anlatan kısa bir mektup",
        instructions:
          "O'zingiz, oilangiz va kundalik qiziqishlaringiz haqida qisqa mektup yozing (35-50 so'z).",
        placeholder:
          "Sevgili arkadaşım, ben üniversitede bilgisayar mühendisliği öğrencisiyim. Ailemle birlikte Taşkent'te yaşıyorum...",
        suggestedLength: "35-50 kelime",
      },
      questions: [
        {
          id: "tr_tomer_basl_1",
          category: "Şimdiki Zaman 1. Çoğul Şahıs",
          question: "Biz her hafta sonu üniversitenin spor salonuna ______.",
          options: [
            { key: "A", text: "gidiyoruz" },
            { key: "B", text: "gidiyorum" },
            { key: "C", text: "gidiyor" },
            { key: "D", text: "gidersiniz" },
          ],
          correctKey: "A",
          explanation:
            "'Biz' shaxs olmoshi 1-shaxs ko'plik qo'shimchasi '-uz' bilan ishlatiladi: 'gidiyoruz'.",
        },
        {
          id: "tr_tomer_basl_2",
          category: "Ayrılma Hâli Eki (-den / -dan)",
          question: "Öğrenciler saat beşte merkez kütüphane______ ayrıldılar.",
          options: [
            { key: "A", text: "-sinden" },
            { key: "B", text: "-sine" },
            { key: "C", text: "-sinde" },
            { key: "D", text: "-sini" },
          ],
          correctKey: "A",
          explanation: "Chiqish kelishigi (qayerdan?): 'kütüphanesinden ayrıldılar'.",
        },
        {
          id: "tr_tomer_basl_3",
          category: "3. Tekil Şahıs İyelik Eki",
          question: "Ahmet'in yeni araba______ çok hızlı ve konforlu bir model.",
          options: [
            { key: "A", text: "-sı" },
            { key: "B", text: "-da" },
            { key: "C", text: "-dan" },
            { key: "D", text: "-sıyla" },
          ],
          correctKey: "A",
          explanation: "Unli bilan tugagan otlarda 3-shaxs birlik egalik qo'shimchasi: 'arabası'.",
        },
        {
          id: "tr_tomer_basl_4",
          category: "Görülen Geçmiş Zaman (-di)",
          question: "Dün akşam ailemizle birlikte geleneksel lokantada nefis yemekler ______.",
          options: [
            { key: "A", text: "yedik" },
            { key: "B", text: "yiyoruz" },
            { key: "C", text: "yiyeceğiz" },
            { key: "D", text: "yersiniz" },
          ],
          correctKey: "A",
          explanation: "'Dün akşam...' o'tgan zamon 1-shaxs ko'plik shakli: 'yedik'.",
        },
        {
          id: "tr_tomer_basl_5",
          category: "Okuduğunu Anlama: Kültür Duyurusu",
          question:
            "Duyuru: 'Yarın hava yağışlı olacağından dolayı bahar konseri kültür merkezinin büyük amfisinde gerçekleştirilecektir.' — Konser nerede yapılacak?",
          options: [
            { key: "A", text: "Kültür merkezinin kapalı amfisinde." },
            { key: "B", text: "Açık hava parkında." },
            { key: "C", text: "Konser tamamen iptal edilmiştir." },
            { key: "D", text: "Üniversite yemekhanesinde." },
          ],
          correctKey: "A",
          explanation:
            "E'londa konsert madaniyat markazining katta amfiteatriga ko'chirilgani bildirilgan.",
        },
      ],
    },
    {
      id: "TOMER-ORTA",
      name: "TÖMER Orta (Akademik Hazırlık • B1/B2)",
      shortName: "TÖMER Orta",
      badge: "TÖMER B1-B2",
      group: "tomer",
      description:
        "Turkiya universitetlarida bakalavr bosqichida tahsil olish (Türkiye Bursları) uchun akademik tayyorgarlik.",
      writingPrompt: {
        topic: "Türkiye'de üniversite eğitimi ve hedefleriniz hakkında niyet mektubu",
        instructions:
          "Nega Turkiya universitetlarini tanladingiz va mutaxassisligingiz bo'yicha qanday maqsadlaringiz bor? (70-100 so'z).",
        placeholder:
          "Türkiye Bursları kapsamında lisans eğitimi alarak bilişim teknolojileri sahasında uzmanlaşmayı hedefliyorum...",
        suggestedLength: "70-100 kelime",
      },
      questions: [
        {
          id: "tr_tomer_orta_1",
          category: "Sıfat-Fiil Ekleri (-an / -en)",
          question:
            "Sempozyumda temiz enerji teknolojilerini ______ bilim insanları ödüllendirildi.",
          options: [
            { key: "A", text: "sunan" },
            { key: "B", text: "sunmuş" },
            { key: "C", text: "sunarken" },
            { key: "D", text: "sunacak" },
          ],
          correctKey: "A",
          explanation:
            "Harakatni bajarayotgan shaxsni ifodalovchi sifatdosh: 'projeleri sunan bilim insanları'.",
        },
        {
          id: "tr_tomer_orta_2",
          category: "Orantılı Zarf-Fiil (-dıkça / -dikçe)",
          question: "Yabancı dilde kitap oku______ sözcük dağarcığınız ve anlama hızınız gelişir.",
          options: [
            { key: "A", text: "-dukça" },
            { key: "B", text: "-duktan" },
            { key: "C", text: "-makla" },
            { key: "D", text: "-madan" },
          ],
          correctKey: "A",
          explanation:
            "Qancha ko'p o'qilsa shuncha ortadi ma'nosidagi bog'lovchi: 'okudukça gelişir'.",
        },
        {
          id: "tr_tomer_orta_3",
          category: "Şart Birleşik Zamanı (-saydı)",
          question:
            "Eğer araştırma raporunu zamanında teslim et______, jüri değerlendirmesine dahil edilecekti.",
          options: [
            { key: "A", text: "-seydi" },
            { key: "B", text: "-se" },
            { key: "C", text: "-miş" },
            { key: "D", text: "-iyor" },
          ],
          correctKey: "A",
          explanation: "Amalga oshmagan o'tgan zamon sharti: 'teslim etseydi... dahil edilecekti'.",
        },
        {
          id: "tr_tomer_orta_4",
          category: "Zıtlık Edatları (-e rağmen)",
          question:
            "Tüm uyarılara ______, güvenlik protokollerine uymayan stajyer yazılı olarak ikaz edildi.",
          options: [
            { key: "A", text: "rağmen" },
            { key: "B", text: "çünkü" },
            { key: "C", text: "için" },
            { key: "D", text: "üzere" },
          ],
          correctKey: "A",
          explanation: "Qarama-qarshilikni bildiruvchi predlog: 'uyarılara rağmen'.",
        },
        {
          id: "tr_tomer_orta_5",
          category: "Okuma ve Akademik Çıkarım",
          question:
            "Metin: 'Elektronik kitapların yaygınlaşması basılı yayıncılığı bitirmemiş, bilakis yayıncıları daha estetik ve kaliteli ciltler üretmeye yöneltmiştir.' — Vurgulanan sonuç:",
          options: [
            {
              key: "A",
              text: "Dijitalleşme basılı kitap üretiminde kalite çıtasını yükseltmiştir.",
            },
            { key: "B", text: "Basılı yayıncılık tamamen sona ermiştir." },
            { key: "C", text: "Okuyucular kitap okumayı bırakmıştır." },
            { key: "D", text: "Elektronik kitapların satışı yasaklanmıştır." },
          ],
          correctKey: "A",
          explanation:
            "Matn raqamli kitoblar an'anaviy kitoblarni yo'q qilmay, aksincha sifatini oshirganini ta'kidlaydi.",
        },
      ],
    },
    {
      id: "TOMER-ILERI",
      name: "TÖMER İleri (Yüksek Lisans & Doktora • C1/C2)",
      shortName: "TÖMER İleri",
      badge: "TÖMER C1-C2",
      group: "tomer",
      description:
        "Magistratura, doktorantura hamda ilmiy tadqiqotlar uchun zarur bo'lgan oliy akademik turk tili sertifikati.",
      writingPrompt: {
        topic: "Yapay zekâ ve etik sorumluluklar üzerine akademik makale özeti",
        instructions:
          "Oliy ta'limda avtomatlashtirilgan intellektual tizimlardan foydalanishning ilmiy va axloqiy oqibatlarini tahlil qiling (90-130 so'z).",
        placeholder:
          "Akademik üretim süreçlerine yapay zekâ araçlarının entegrasyonu, fikri mülkiyet ve araştırma etiği bağlamında çok boyutlu tartışmaları beraberinde getirmektedir...",
        suggestedLength: "90-130 kelime",
      },
      questions: [
        {
          id: "tr_tomer_ileri_1",
          category: "İleri Düzey Pekiştirmeli Bağlaç",
          question:
            "Gerçekleştirilen yapısal reformlar cari açığı kapat______ kalmamış, doğrudan yabancı yatırımları da cezbetmiştir.",
          options: [
            { key: "A", text: "-makla" },
            { key: "B", text: "-masına" },
            { key: "C", text: "-madan" },
            { key: "D", text: "-dıkça" },
          ],
          correctKey: "A",
          explanation:
            "'...-makla kalmayıp / kalmamış' nafaqat balki ma'nosidagi akademik konstruksiyadir.",
        },
        {
          id: "tr_tomer_ileri_2",
          category: "Yüksek Akademik Üslup ve Kelime Tercihi",
          question:
            "Araştırmacının sunduğu ampirik bulgular, iktisat tarihindeki yerleşik tezleri kökünden ______ mahiyettedir.",
          options: [
            { key: "A", text: "sarsacak" },
            { key: "B", text: "yatıştıracak" },
            { key: "C", text: "erteleyecek" },
            { key: "D", text: "gizleyecek" },
          ],
          correctKey: "A",
          explanation:
            "Yuqori ilmiy ritorikada eskicha dogmalarni rad etish ma'nosida 'yerleşik tezleri sarsacak mahiyette' qo'llaniladi.",
        },
        {
          id: "tr_tomer_ileri_3",
          category: "Sentaks ve Şart Zarf-Fiili (-mediği sürece)",
          question:
            "Toplumsal eşitsizliklerin yapısal nedenleri berrak bir biçimde tahlil edil______ sürece kalıcı refah sağlanamaz.",
          options: [
            { key: "A", text: "-mediği" },
            { key: "B", text: "-meden" },
            { key: "C", text: "-dikten" },
            { key: "D", text: "-mekle" },
          ],
          correctKey: "A",
          explanation:
            "'-mediği sürece' modali (qilinmagunicha, shart bajarilmasa) zaruriy shartni bildiradi.",
        },
        {
          id: "tr_tomer_ileri_4",
          category: "Kalıplaşmış Mecaz ve Deyimler",
          question:
            "Rektörlük, uluslararası akreditasyon süreçlerinde liyakat ve şeffaflığı temel ilke ______ bilmiştir.",
          options: [
            { key: "A", text: "şiar" },
            { key: "B", text: "paye" },
            { key: "C", text: "hibe" },
            { key: "D", text: "meyil" },
          ],
          correctKey: "A",
          explanation:
            "'Şiar bilmek / şiar edinmek' — bosh maqsad va qat'iy tamoyil qilib belgilash demakdir.",
        },
        {
          id: "tr_tomer_ileri_5",
          category: "Felsefi ve Kuramsal Metin Analizi",
          question:
            "Metin: 'Kültür durağan bir antika koleksiyonu değil, her kuşakta yeniden üretilen devingen bir anlamlar örgüsüdür. Onu dondurmaya çalışmak, özünü tüketmektir.' — Metnin ana fikri nedir?",
          options: [
            {
              key: "A",
              text: "Kültür statik değil, sürekli yenilenen canlı ve dinamik bir süreçtir.",
            },
            { key: "B", text: "Eski geleneklerin tamamı terk edilmelidir." },
            { key: "C", text: "Kültür sadece müzelerde saklanmalıdır." },
            { key: "D", text: "Gelecek nesiller kültürel mirasa ilgi duymamaktadır." },
          ],
          correctKey: "A",
          explanation:
            "Matn madaniyatning muzlab qolgan ashyo emas, balki doimiy dinamik rivojlanuvchi jarayon ekanini uqtiradi.",
        },
      ],
    },
  ],
};
