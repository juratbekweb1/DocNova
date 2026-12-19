"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { toNewUzbekDeep, type UzScript } from "@/lib/uzbek-new-alphabet";
import { UzScriptDomConverter } from "./uz-script-dom-converter";

export type Lang = "uz" | "ru" | "en" | "tr";

export const translations = {
  uz: {
    sidebarDashboard: "Boshqaruv paneli",
    sidebarStudents: "Talabalar uchun",
    navStudents: "Talabalar uchun",
    navHome: "Bosh sahifa",
    navServices: "Xizmatlar",
    navHelp: "Yordam",
    navImage: "Rasm tashlash",
    navAiChat: "AI Chat",
    sidebarCoursework: "Kurs ishi uchun",
    navCoursework: "Kurs ishi uchun",
    sidebarAcademic: "Akademik",
    sidebarAts: "ATS Tahlili",
    sidebarDocuments: "Hujjatlar",
    sidebarRefinement: "Tahrirlash",
    sidebarSaved: "Saqlangan hujjatlar",
    sidebarSettings: "Sozlamalar va Profil",
    sidebarHelp: "Yordam va Qo'llab-quvvatlash",
    topbarSearch: "Hujjatlarni qidirish...",
    topbarNewDoc: "Yangi hujjat",
    topbarProfile: "Profil",
    topbarSettings: "Sozlamalar",
    topbarHelp: "Yordam",
    topbarLogout: "Tizimdan chiqish",
    welcomeGreeting: "Xush kelibsiz",
    welcomeSubtitle:
      "Bugun qanday hujjat yaratasiz? AI yordamida professional hujjatlarni bir necha daqiqada tayyorlang.",
    activePlanLabel: "Faol tarif",
    aiGenerationsLabel: "AI Yaratishlar",
    cvAnalyzerLabel: "CV Tahlili",
    ieltsMocksLabel: "IELTS Sinovlari",
    quickCreateTitle: "Tezkor yaratish",
    toolCoursework: "Kurs ishi generatori",
    toolCourseworkDesc: "Tuzilgan akademik kurs ishlarini avtomatik yarating.",
    toolEssay: "Insho / Hisobot yaratuvchi",
    toolEssayDesc: "Ta'sirchan insholar va batafsil hisobotlar tuzing.",
    toolApplications: "Rasmiy arizalar",
    toolApplicationsDesc: "Universitet va ish joyi uchun rasmiy ariza shakllarini yarating.",
    toolSlides: "Kurs ishidan taqdimotga",
    toolSlidesDesc: "Kurs ishingizdan PPTX taqdimotlar yarating.",
    toolPlagiarism: "Plagiat tekshiruvchi",
    toolPlagiarismDesc: "Hujjatlaringizni plagiat va AI matniga tekshiring.",
    toolResume: "Rezyume yaratuvchi",
    toolResumeDesc: "Daqiqalar ichida ATS-do'stona rezyumelar yarating.",
    // Navbar
    login: "Kirish",
    getStarted: "Boshlash",
    dashboard: "Boshqaruv paneli",
    adminPanel: "Admin panel",
    logout: "Chiqish",

    // Feature pages - shared
    backToHome: "Bosh sahifaga qaytish",
    skipToContent: "Asosiy kontentga o'tish",
    DocNovaFeatures: "DocNova Xususiyatlari",

    // AI Writing
    aiFeature: "AI Xususiyati",
    aiWritingTitle: "AI Yordamida Yozuv",
    aiWritingDesc:
      "Qo'pol yozuvlaringizni joylashtiring va AI ularni rekruterlarga taassurot qoldiradigan hamda ATS tizimlaridan o'tadigan aniq, moslashtirilgan resume bandlariga aylantirsin.",
    tryExample: "Namuna sinab ko'ring",
    jobTitle: "Ish unvoni",
    roughNotes: "Qo'pol yozuvlar",
    words: "so'z",
    improving: "Yaxshilanmoqda...",
    improveWithAI: "AI bilan yaxshilash",
    clear: "Tozalash",
    aiOutput: "AI Natijasi",
    stronger: "+340% kuchliroq",
    copy: "Nusxa olish",
    copied: "Nusxalandi!",
    outputPlaceholder: "AI bilan yaxshilangan bandlar shu yerda paydo bo'ladi",
    writingTips: "Yozish Maslahatlari",
    proTip: "Pro maslahat",
    proTipText:
      "Har bir bandni muayyan ish tavsifiga moslashtirish callback koeffitsiyentini 3x oshiradi.",

    // ATS
    atsFeature: "ATS Xususiyati",
    atsTitle: "ATS ga tayyor formatlash",
    atsDesc:
      "Resumeyingizni joylashtiring va u Fortune 500 kompaniyalari ishlatidigai arizachilarni kuzatish tizimlariga qarshi qanday ishlashini bir zumda ko'ring.",
    pasteResume: "Resumeyingizni joylashtiring",
    useSample: "Namuna ishlatish",
    analyzing: "Tahlil qilinmoqda...",
    checkATS: "ATS ballini tekshirish",
    reset: "Qayta o'rnatish",
    atsPlaceholder: "To'liq resume matnini shu yerga joylashtiring...",
    atsWaiting: 'Resumeyingizni joylashtiring va "ATS ballini tekshirish" tugmasini bosing',
    atsAnalyzing: "50+ ATS tizimiga qarshi resumeyingiz tahlil qilinmoqda...",
    atsScore: "ATS Balli",
    needsWork: "Yaxshilash zarur",
    potentialScore: "Tuzatishlardan keyin potentsial ball",
    keywordAnalysis: "Kalit so'zlar tahlili",
    issuesFound: "Muammolar topildi",
    suggestions: "Tavsiyalar",

    // Exports
    exportFeature: "Eksport Xususiyati",
    exportTitle: "Bir marta bosish bilan eksport",
    exportDesc:
      "Ma'lumotlaringizni to'ldiring va bir necha soniyada mukammal resume PDF yoki DOCX formatida eksport qiling.",
    exportPDF: "PDF eksport",
    exportDOCX: "DOCX eksport",
    personalInfo: "Shaxsiy ma'lumotlar",
    fullName: "To'liq ism",
    email: "Email",
    phone: "Telefon",
    profSummary: "Kasbiy qisqacha ma'lumot",
    experience: "Tajriba",
    company: "Kompaniya",
    role: "Lavozim",
    period: "Davr",
    skillsEdu: "Ko'nikmalar va Ta'lim",
    skills: "Ko'nikmalar (vergul bilan ajratilgan)",
    education: "Ta'lim",

    // Preview
    liveFeature: "Jonli Xususiyat",
    previewTitle: "Real vaqt rejimida ko'rish",
    previewDesc:
      "Chapda resumeyingizni tahrirlang va o'ngda bir zumda yangilanishini kuzating. Kechikish yo'q, yangilash kerak emas.",
    personal: "Shaxsiy",
    skillsTab: "Ko'nikmalar",
    position: "Lavozim",
    bulletPoints: "Bandlar",
    summary: "Qisqacha",
    yourName: "Ismingiz",

    // Templates
    templatesFeature: "Shablonlar",
    templatesTitle: "Premium Shablonlar",
    templatesDesc:
      "20+ professionally designed shablonlar ichidan tanlang. Har biri muayyan soha, lavozim darajasi va vizual uslub uchun yaratilgan.",
    preview: "Ko'rish",
    useThis: "Shu shablondan foydalanish",
    selected: "Tanlandi!",
    templateSelected: "✓ Shablon tanlandi",

    // Versions
    versionsFeature: "Tarix",
    versionsTitle: "Versiyalar tarixi",
    versionsDesc:
      "Har bir o'zgarish avtomatik saqlanadi. Resume ning istalgan oldingi versiyasini ko'rib chiqing, solishtiring va tiklang.",
    allVersions: "Barcha versiyalar",
    saveNow: "Hozir saqlash",
    snapshot: "Snapshot",
    changesIn: "Ushbu versiya o'zgarishlari",
    stopCompare: "Solishtirmaslash",
    compare: "Solishtirish",
    restore: "Tiklash",
    restored: "Tiklandi!",
    comparingWith: "bilan solishtirish",
    improvement: "Yaxshilanish",
    original: "asl nusxa",
    current: "joriy",

    heroTagline: "Maqsadli mutaxassislar uchun sun'iy intellektga asoslangan rezume yaratuvchisi",
    heroTitle1: "Ajoyib rezumeni ",
    heroTitle2: "aniqlik, tezlik,",
    heroTitle3: " va ishonch bilan yarating.",
    heroDesc:
      "DocNova sun'iy intellekt yordamini, ATSga tayyor formatlashni va mukammal shablonlarni birlashtiradi, shunda keyingi arizangizni topshirish osonlashadi.",
    startBuildingFree: "Bepul yaratishni boshlash",
    seeBuilderInAction: "Yaratuvchini amalda ko'ring",
    usedBy: "12,000+ ish qidiruvchilar tomonidan foydalaniladi",
    avgSatisfaction: "4.9/5 o'rtacha qoniqish",
    resumePreview: "Rezume ko'rinishi",
    socialProof1: "Tech Careers'da tavsiya etilgan",
    socialProof2: "Masofaviy jamoalar tomonidan ishonchli",
    socialProof3: "Karyera maslahatchilari tomonidan sevilgan",
    socialProof4: "4.9/5 baholangan",
    keyFeatures: "Asosiy xususiyatlar",
    featuresTitle1: "Yaxshiroq rezume yaratish uchun ",
    featuresTitle2: "kerak bo'lgan barcha narsa ",
    featuresTitle3: "tezroq.",
    featuresDesc:
      "Oltita kuchli vosita, bitta uzluksiz ish jarayoni — murakkablikni emas, natijalarni xohlaydigan professionallar uchun yaratilgan.",
    exploreFeature: "Xususiyatni o'rganish",

    statActiveUsers: "Faol foydalanuvchilar",
    statInterviewRate: "Intervyu darajasi",
    statUserRating: "Foydalanuvchi reytingi",
    statAvgBuildTime: "O'rtacha yaratish vaqti",

    demoTagline: "Jonli Rezyume Generatori Demusi",
    demoTitle: "O'zingiz haqingizda oddiy yozing — AI uni mukammal rezyumega aylantirsin.",
    demoDesc:
      "Quyidagi maydonga tajribangizni oddiy so'zlar bilan yozib, 'Yaratish' tugmasini bosing va sun'iy intellekt natijasini bir zumda ko'ring.",
    profSummaryTag: "1. O'zingiz haqingizda xulosa (Summary)",
    profSummaryDesc:
      "Oddiy qoralamani professional, ish beruvchilarni jalb qiladigan kuchli jumlalarga aylantirish.",
    expBuilder: "2. Ish tajribasini tartibga solish",
    expBuilderDesc: "Ish joylaringizni surib (drag & drop) tartiblang va AI maslahatlarini oling.",
    demoInputDefault:
      "5 yil davomida dizayner bo'lib ishladim. Jamoani boshqardim, natijani 40% ga oshirdim.",
    demoOutputDefault:
      "5+ yillik tajribaga ega yetakchi mahsulot dizayneri. Murakkab loyihalarni muvaffaqiyatli amalga oshirgan, jamoani boshqargan va foydalanuvchilar faolligini 40% ga oshirishga erishgan yuqori malakali mutaxassis.",
    demoInputPlaceholder: "O'zingiz haqingizda oddiy so'zlar bilan yozing...",
    demoGenerateBtn: "Yaratish (AI Takomillashtirish)",
    demoGeneratingBtn: "AI Yaratmoqda...",
    demoDragHint: "Ish joylarini o'rnini almashtirish uchun torting (Drag & drop):",
    demoSuggestionLabel: "AI Tavsiyasi:",
    demoSuggestionText:
      "Ish tajribangizni 'Mas'ul edim' deyish o'rniga 'Boshqardim', 'Muvaffaqiyatli joriy qildim' kabi kuchli harakat so'zlari bilan boshlang.",

    templatesTagline: "Shablonlar",
    templatesHeadline: "Hikoyangizga va maqsadli rolingizga mos keladigan dizaynni tanlang.",

    pricingTagline: "Narxlar",
    pricingTitle: "Bepul boshlang va ko'proq imkoniyatlarga tayyor bo'lganingizda yangilang.",
    viewPlans: "Rejalarni ko'rish",
    freePlan: "Bepul",
    freePlanDesc:
      "3 ta bepul token bilan birinchi ishlaringizni tayyorlang va platformani sinab ko‘ring.",
    proPlan: "Pro",
    proPlanDesc: "Har oy muntazam yozadigan talabalar uchun: kurs ishi, referat va slaydlar.",
    premiumPlan: "Premium",
    premiumPlanDesc: "Diplom yili va katta hajmdagi ishlar uchun eng yuqori oylik limitlar.",
    priceFree: "0 UZS",
    pricePro: "39 000 so'm",
    pricePremium: "69 000 so'm",
    usageLimitTitle: "Foydalanish limiti tugadi",
    usageLimitDesc:
      "Siz ushbu bo'limdan bepul foydalanish limitingizni (1 marta) ishlatib bo'ldingiz. Cheklovsiz davom etish uchun Pro yoki Premium obunasini xarid qiling.",
    upgradeNow: "Obunani yangilash",
    closeBtn: "Yopish",

    checkoutTitle: "Xavfsiz To'lov",
    checkoutDesc:
      "Rejangizni tanlang va qisqa fursatda DocNova'ning barcha premium imkoniyatlaridan foydalanishni boshlang.",
    orderSummary: "Buyurtma tafsilotlari",
    paymentMethod: "To'lov usuli",
    cardNumber: "Karta raqami",
    cardHolder: "Karta egasi",
    expiryDate: "Amal qilish muddati",
    cvv: "CVV",
    payNow: "To'lovni amalga oshirish",
    processing: "Qayta ishlanmoqda...",
    paymentSuccess: "To'lov muvaffaqiyatli amalga oshirildi!",
    paymentSuccessDesc:
      "Tabriklaymiz, sizning hisobingiz yangilandi. Endi barcha premium xususiyatlardan cheklovsiz foydalanishingiz mumkin.",
    paymentFailed: "To'lov rad etildi",
    insufficientFunds:
      "Kartangizda mablag' yetarli emas. Iltimos, hisobingizni to'ldirib qayta urinib ko'ring.",
    tryAgain: "Qayta urinib ko'rish",
    backToDashboard: "Boshqaruv paneliga qaytish",

    testimonialsTagline: "Tavsiyalar",
    testimonialsTitle: "Odamlar bosim ostida aniqlik kerak bo'lganda DocNova'ga ishonishadi.",
    testimonial1:
      "“Ko'rsatmalar tajribamni kuchli, zamonaviy rezumega aylantirishni osonlashtirdi.”",
    testimonial2:
      "“Men standart shablondan voz kechdim va har bir arizada o'zimga ko'proq ishonch hosil qildim.”",

    faqTagline: "TSS",
    faqTitle: "Biz eng ko'p eshitadigan savollarga javoblar.",

    ctaTitle: "Siz kabi qattiq ishlaydigan rezume yaratishga tayyormisiz?",
    ctaDesc:
      "Bepul yaratish bilan boshlang, sun'iy intellekt bilan takomillashtiring va keyingi imkoniyatga tayyor bo'lgan mukammal rezumeni eksport qiling.",
    getStartedToday: "Bugundan boshlang",

    footerCopyright: "© 2026 DocNova. Keyingi bobiingizni yarating.",
    footerFeatures: "Xususiyatlar",
    footerPricing: "Narxlar",
    footerFAQ: "TSS",

    featAiWritingTitle: "AI bilan tez va to'g'ri yozish",
    featAiWritingDesc:
      "O'zingiz haqingizdagi qisqa qoralamalarni kiritasiz — sun'iy intellekt uni jozibali, professional va imloviy xatolarsiz chiroyli gaplarga aylantirib beradi.",
    featAiBadge: "AI Yordamchi",
    featAiStatLabel: "tezroq yozish",
    featAtsTitle: "Kompaniyalar talabiga 100% mos",
    featAtsDesc:
      "Katta kompaniyalar va HR mutaxassislari foydalanadigan rezyume tekshirish tizimlaridan (ATS) muammosiz o'tadi va rad etilish xavfini kamaytiradi.",
    featAtsBadge: "HR Standart",
    featAtsStatLabel: "o'tish ehtimoli",
    featExportTitle: "Bir bosishda eksport qilish",
    featExportDesc:
      "Tayyor rezyumengizni buzilmasdan, chiroyli dizaynda to'g'ridan-to'g'ri PDF yoki Word (DOCX) formatida yuklab oling.",
    featExportBadge: "PDF va DOCX",
    featExportStatLabel: "eksport vaqti",
    featPreviewTitle: "Jonli natijani ko'rish",
    featPreviewDesc:
      "Ma'lumotlaringizni yozayotganingizda rezyumengiz qanday ko'rinishda chiqayotgani o'ng tomonda bir zumda, jonli ravishda aks etib turadi.",
    featPreviewBadge: "Jonli Ko'rinish",
    featPreviewStatLabel: "kechikishsiz",
    featTemplatesTitle: "Barcha kasblar uchun 20+ shablon",
    featTemplatesDesc:
      "Dasturchilar, talabalar, o'qituvchilar, shifokorlar va boshqaruvchilar uchun maxsus yaratilgan chiroyli dizaynlar to'plami.",
    featTemplatesBadge: "20+ Shablon",
    featTemplatesStatLabel: "dizaynlar",
    featVersionsTitle: "Cheksiz rezyumelar saqlash",
    featVersionsDesc:
      "Bir nechta turli sohalar uchun alohida-alohida rezyumelar ochib saqlang va xohlagan vaqtingizda osongina tahrirlang yoki nusxa ko'chiring.",
    featVersionsBadge: "Avto saqlash",
    featVersionsStatLabel: "cheksiz variant",

    tplModernExecutive: "Zamonaviy Rahbar",
    tplModernExecutiveDesc: "Rahbarlik va boshqaruv rollari uchun aniq iyerarxiya.",
    tplProductDesigner: "Mahsulot Dizayneri",
    tplProductDesignerDesc: "Mahsulot portfellari va ijodiy jamoalar uchun yaratilgan.",
    tplStartupOperator: "Startap Operatori",
    tplStartupOperatorDesc:
      "O'sish bosqichidagi kompaniyalar uchun moslashuvchan, tezkor dizaynlar.",

    faq1Q: "DocNova birinchi marta rezume yozayotganlar uchun mos keladimi?",
    faq1A:
      "Ha. Yo'naltirilgan yaratuvchi dizayn yoki yozish tajribasiga ehtiyoj sezmasdan birinchi rezumeyingizni yaratishni osonlashtiradi.",
    faq2Q: "Xuddi shu rezumeni turli rollar uchun moslashtira olamanmi?",
    faq2A:
      "Albatta. Siz har bir ariza uchun bo'limlarni nusxalashingiz va sozlashingiz yoki bitta ish stolida bir nechta versiyalarni saqlashingiz mumkin.",
    faq3Q: "Siz PDF va Word-ga eksport qilishni qo'llab-quvvatlaysizmi?",
    faq3A:
      "Ha. Rezumeyingizni yollovchilar va ishga qabul qilish guruhlari bilan bo'lishish uchun PDF yoki DOCX formatiga eksport qilishingiz mumkin.",

    // Nav
    navChat: "AI bilan aloqa",
    navTools: "Asboblar (Tools)",
    navTemplates: "Shablonlar",
    navPricing: "Tariflar",
    navFAQ: "FAQ",

    // Tools Hub
    everythingYouNeed: "Barcha ishlarni bitirish uchun",
    everythingYouNeedHighlight: "kerak bo'lgan hamma narsa.",
    toolsHubDesc:
      "Sizning samaradorligingizni oshirish uchun sun'iy intellektga asoslangan vositalar, generatorlar va yordamchi dasturlar to'plami.",
    searchPlaceholder: "Asboblar, xususiyatlar yoki shablonlarni qidiring...",
    continueWhereLeftOff: "Qolgan joydan davom eting",
    allTools: "Barcha Asboblar",
    myFavorites: "Mening Sevimlilarim ⭐",
    whatAreYouHereToDo: "Bu yerda nima qilmoqchisiz?",
    exploreCategories: "Sizga kerak bo'lgan narsani topish uchun toifalarni o'rganing.",
    noFavorites: "Hali sevimlilar yo'q",
    clickHeart: "Ushbu joyda saqlash uchun istalgan asbobning yurakchasini bosing.",
    noToolsFound: "Hech qanday asbob topilmadi",
    adjustSearch: "Qidiruv so'rovini o'zgartirib ko'ring.",
    clearSearch: "Qidiruvni tozalash",
    popular: "OMMABOP",
    proBadge: "PRO",
    continue: "Davom etish",
    ctrlK: "Ctrl+ K",
    search: "Qidirish",

    // Categories
    catEdu: "🎓 Ta'lim Markazi",
    catEduDesc: "O'qish va testlarga tayyorgarlikni tezlashtiradigan aqlli vositalar.",
    catCareer: "💼 Karyera Markazi",
    catCareerDesc: "Orzuingizdagi ishga kirish uchun kerak bo'lgan barcha narsa.",
    catWriting: "✍️ AI Yozuvchi",
    catWritingDesc: "Ish jarayoningizni tezlashtirish uchun samaradorlik vositalari.",
    catUtils: "🛠️ Tezkor Yordamchilar",
    catUtilsDesc: "Kundalik vazifalar uchun qulay asboblar.",
    catFiles: "📄 Fayllar bilan Ishlash",
    catFilesDesc: "Hujjatlarni formatlang, aylantiring va boshqaring.",

    // Tools
    toolIelts: "IELTS Mock Test",
    toolIeltsDesc: "Barcha qismlar uchun AI baholashiga ega to'liq IELTS simulyatsiyasi.",
    toolCefr: "CEFR Daraja Testi",
    toolCefrDesc: "Aniq A1-C2 ingliz tilini bilish darajasini aniqlash.",
    toolSat: "SAT Raqamli Amaliyot",
    toolSatDesc: "Matematika va O'qish/Yozish uchun sinov testlari.",
    toolAiStudy: "AI O'quv Yordamchisi",
    toolAiStudyDesc: "PDF dan xulosalar, kartochkalar va testlar yarating.",
    toolResumeBuilder: "Rezume Yaratuvchi",
    toolResumeBuilderDesc: "Bir necha daqiqada ATS ga mos rezumelar yarating.",
    toolCvAnalyzer: "CV Tahlilchi",
    toolCvAnalyzerDesc: "Sizning CV uchun AI bahosi va yaxshilash tavsiyalari.",
    toolCoverLetter: "Cover Letter AI",
    toolCoverLetterDesc: "Ish tavsiflariga asoslangan moslashtirilgan motivatsion xatlar yarating.",
    toolInterviewPrep: "Intervyu Tayyorgarlik AI",
    toolInterviewPrepDesc: "HR va texnik savollar bilan sinov intervyusi.",
    toolAiWriterPro: "AI Yozuvchi Pro",
    toolAiWriterProDesc: "Elektron pochta, hisobot va maqolalarni bir zumda tayyorlang.",
    toolQrGen: "QR Generator",
    toolQrGenDesc: "URL yoki matndan zudlik bilan QR kodlar yarating.",
    toolPasswordGen: "Parol Gen",
    toolPasswordGenDesc: "Kuchli va xavfsiz parollar yarating.",
    toolWordCounter: "So'z Hisoblagich",
    toolWordCounterDesc: "So'zlar, belgilar va o'qish vaqtini hisoblang.",
    toolMergePdf: "PDF Birlashtirish",
    toolMergePdfDesc: "Bir nechta PDF fayllarni bittasiga birlashtiring.",
    toolCompressPdf: "PDF Siqish",
    toolCompressPdfDesc: "PDF hujjatlaringiz hajmini kamaytiring.",
    toolPdfToWord: "PDF dan Word ga",
    toolPdfToWordDesc: "Matnni ajratib oling va PDF ni tahrirlanadigan formatlarga o'zgartiring.",

    // Filters
    filterResume: "Rezume",
    filterPdf: "PDF",
    filterIelts: "IELTS",
    filterCoverLetter: "Motivatsion xat",
    filterAiWriter: "AI Yozuvchi",
    filterTranslator: "Tarjimon",
    filterGrammar: "Grammatika",
    // Admin Panel & Nav
    adminTitle: "Admin Boshqaruv Paneli",
    adminSubtitle: "Saytning to'liq statistikasi, kirish-chiqishlar va moliyaviy holati.",
    adminOnline: "Tizim faol (Online)",
    adminTotalUsers: "Jami Foydalanuvchilar",
    adminMrr: "Oylik Tushum (MRR)",
    adminAiTokens: "Jami AI Tokenlar",
    adminActiveSubs: "Faol Obunalar",
    adminRecentUsers: "So'nggi Ro'yxatdan O'tganlar",
    adminSecurityLogs: "Xavfsizlik Jurnali",
    adminColUser: "Foydalanuvchi",
    adminColRole: "Rol",
    adminColDate: "Sana",
    adminColEvent: "Hodisa",
    adminColIp: "IP Manzil",
    adminNavTelemetry: "Statistika",
    adminNavPricing: "Tariflar",
    adminNavPromo: "Promokodlar",
    adminNavUsers: "Foydalanuvchilar",
    adminExitDashboard: "Boshqaruv paneliga qaytish",
    superAdminTitle: "Bosh Admin",
    adminPanelTitle: "Admin Panel",

    // Dashboard Recent Documents & Statuses
    recentDocsTitle: "So'nggi hujjatlar",
    viewAll: "Barchasini ko'rish",
    noDocsTitle: "Hali hujjatlaringiz yo'q",
    noDocsDesc: "AI yordamida birinchi professional hujjatingizni bir necha daqiqada yarating.",
    createNewDoc: "Yangi hujjat yaratish",
    statusCompleted: "Tayyor",
    statusInProgress: "Jarayonda",
    statusDraft: "Qoralama",

    // Documents Page
    documentsTitle: "Hujjatlar",
    documentsDesc: "Rezyumelar, arizalar va barcha hujjatlaringizni boshqaring.",

    // Plans
    planFree: "Tekin (Free)",
    planPro: "Pro",
    planPremium: "Premium",

    // AI Tools
    aiToolsTitle: "AI Asboblar Markazi",
    aiToolsDesc: "Kuchli AI yordamchilari bilan karyera hujjatlaringizni mukammallashtiring.",
    toolImproveWriting: "Yozuvni yaxshilash",
    toolImproveWritingDesc: "Matnni joylashtiring va AI uni professional ohangga keltiradi.",
    toolGenSummary: "Rezyume xulosasi yaratish",
    toolGenSummaryDesc: "Kuchli va ta'sirchan professional xulosa yarating.",
    toolGenExp: "Tajriba bandlarini tuzish",
    toolGenExpDesc: "Oddiy qoralamalarni kuchli rezyume bandlariga aylantiring.",
    toolGenCover: "Muqova xati yaratish",
    toolGenCoverDesc: "Vakansiyaga moslashtirilgan shaxsiy muqova xati tuzing.",
    toolAtsAnalyzer: "ATS Tahlilchi",
    toolAtsAnalyzerDesc: "Rezyumeyingizni zamonaviy ATS talablariga mosligini tekshiring.",
    toolTranslate: "Professional Tarjima",
    toolTranslateDesc: "Hujjatlarni professional uslubni saqlagan holda tarjima qiling.",

    // Main Hubs (Landing Page)
    hubCvBuilderTitle: "AI Rezyume (CV) Yaratuvchi",
    hubCvBuilderDesc:
      "20+ zamonaviy shablonlar, qulay tahrirlagich va bir bosishda PDF yoki Word formatida yuklab olish imkoniyatiga ega professional rezyume yaratuvchi.",
    hubCvBuilderBadge: "Rezyume Shablonlar",
    hubCvBuilderStat: "20+",
    hubCvBuilderStatLabel: "Dizaynlar",
    hubCopilotTitle: "AI Karyera & Suhbat Maslahatchisi",
    hubCopilotDesc:
      "24/7 ishlaydigan aqlli yordamchi. Rezyumeni kuchaytirish, ish topish, ish beruvchilar bilan suhbatdan o'tish bo'yicha shaxsiy maslahat oling.",
    hubCopilotBadge: "AI Maslahatchi",
    hubCopilotStat: "24/7",
    hubCopilotStatLabel: "Onlayn Yordam",
    hubMockTestTitle: "Xorijiy Tillar & Ish Suhbati (Mock Test)",
    hubMockTestDesc:
      "Ingliz, Rus va Turk tillarini o'rganish, IELTS/CEFR darajasini tekshirish hamda ishga kirishdagi suhbatlarga (intervyu) AI bilan jonli tayyorgarlik ko'rish.",
    hubMockTestBadge: "Til & Intervyu",
    hubMockTestStat: "AI",
    hubMockTestStatLabel: "Test & Tahlil",
  },
  ru: {
    sidebarDashboard: "Панель управления",
    sidebarStudents: "Студентам",
    navStudents: "Студентам",
    navHome: "Главная",
    navServices: "Сервисы",
    navHelp: "Помощь",
    navImage: "Загрузить фото",
    navAiChat: "AI Чат",
    sidebarCoursework: "Для курсовых работ",
    navCoursework: "Для курсовых работ",
    sidebarAcademic: "Академический",
    sidebarAts: "ATS Анализатор",
    sidebarDocuments: "Документы",
    sidebarRefinement: "Редактирование",
    sidebarSaved: "Сохраненные документы",
    sidebarSettings: "Настройки и Профиль",
    sidebarHelp: "Помощь и Поддержка",
    topbarSearch: "Поиск документов...",
    topbarNewDoc: "Новый документ",
    topbarProfile: "Профиль",
    topbarSettings: "Настройки",
    topbarHelp: "Помощь",
    topbarLogout: "Выйти из системы",
    welcomeGreeting: "Добро пожаловать",
    welcomeSubtitle:
      "Какой документ вы хотите создать сегодня? Создавайте профессиональные документы за считанные минуты с помощью ИИ.",
    activePlanLabel: "Текущий тариф",
    aiGenerationsLabel: "Генерации ИИ",
    cvAnalyzerLabel: "Анализ резюме",
    ieltsMocksLabel: "IELTS Тесты",
    quickCreateTitle: "Быстрое создание",
    toolCoursework: "Генератор курсовых",
    toolCourseworkDesc: "Создавайте структурированные академические курсовые работы автоматически.",
    toolEssay: "Конструктор эссе / отчетов",
    toolEssayDesc: "Создавайте убедительные эссе и подробные отчеты.",
    toolApplications: "Официальные заявления",
    toolApplicationsDesc: "Создавайте официальные бланки заявлений для университетов и работы.",
    toolSlides: "Курсовая в презентацию",
    toolSlidesDesc: "Создавайте презентации PPTX из вашей курсовой работы.",
    toolPlagiarism: "Проверка на плагиат",
    toolPlagiarismDesc: "Проверяйте документы на плагиат и текст, созданный ИИ.",
    toolResume: "Конструктор резюме",
    toolResumeDesc: "Создавайте резюме, совместимые с ATS, за считанные минуты.",
    login: "Войти",
    getStarted: "Начать",
    dashboard: "Панель управления",
    adminPanel: "Панель администратора",
    logout: "Выйти",
    backToHome: "На главную",
    skipToContent: "Перейти к содержимому",
    DocNovaFeatures: "Функции DocNova",
    aiFeature: "AI Функция",
    aiWritingTitle: "Написание с помощью AI",
    aiWritingDesc:
      "Вставьте черновые заметки и позвольте AI превратить их в чёткие, персонализированные пункты резюме, которые впечатлят рекрутеров и пройдут ATS.",
    tryExample: "Попробовать пример",
    jobTitle: "Должность",
    roughNotes: "Черновые заметки",
    words: "слов",
    improving: "Улучшение...",
    improveWithAI: "Улучшить с AI",
    clear: "Очистить",
    aiOutput: "Результат AI",
    stronger: "+340% сильнее",
    copy: "Копировать",
    copied: "Скопировано!",
    outputPlaceholder: "Улучшенные пункты появятся здесь",
    writingTips: "Советы по написанию",
    proTip: "Совет профессионала",
    proTipText:
      "Адаптируйте каждый пункт к конкретному описанию вакансии для увеличения отклика в 3 раза.",
    atsFeature: "ATS Функция",
    atsTitle: "ATS-готовое форматирование",
    atsDesc:
      "Вставьте резюме и сразу узнайте, как оно работает в системах отслеживания кандидатов, используемых компаниями Fortune 500.",
    pasteResume: "Вставьте ваше резюме",
    useSample: "Использовать образец",
    analyzing: "Анализируется...",
    checkATS: "Проверить ATS балл",
    reset: "Сброс",
    atsPlaceholder: "Вставьте полный текст резюме здесь...",
    atsWaiting: "Вставьте резюме и нажмите «Проверить ATS балл»",
    atsAnalyzing: "Анализ резюме в 50+ ATS системах...",
    atsScore: "ATS Балл",
    needsWork: "Требует улучшения",
    potentialScore: "Потенциальный балл после исправлений",
    keywordAnalysis: "Анализ ключевых слов",
    issuesFound: "Найдены проблемы",
    suggestions: "Рекомендации",
    exportFeature: "Экспорт",
    exportTitle: "Экспорт одним кликом",
    exportDesc: "Заполните данные и экспортируйте резюме в PDF или DOCX за секунды.",
    exportPDF: "Экспорт PDF",
    exportDOCX: "Экспорт DOCX",
    personalInfo: "Личная информация",
    fullName: "Полное имя",
    email: "Email",
    phone: "Телефон",
    profSummary: "Профессиональное резюме",
    experience: "Опыт",
    company: "Компания",
    role: "Должность",
    period: "Период",
    skillsEdu: "Навыки и образование",
    skills: "Навыки (через запятую)",
    education: "Образование",
    liveFeature: "Живая функция",
    previewTitle: "Предпросмотр в реальном времени",
    previewDesc: "Редактируйте резюме слева и наблюдайте мгновенное обновление справа.",
    personal: "Личное",
    skillsTab: "Навыки",
    position: "Позиция",
    bulletPoints: "Пункты",
    summary: "Резюме",
    yourName: "Ваше имя",
    templatesFeature: "Шаблоны",
    templatesTitle: "Премиум шаблоны",
    templatesDesc: "Выберите из 20+ профессионально разработанных шаблонов.",
    preview: "Просмотр",
    useThis: "Использовать",
    selected: "Выбрано!",
    templateSelected: "✓ Шаблон выбран",
    versionsFeature: "История",
    versionsTitle: "История версий",
    versionsDesc:
      "Каждое изменение автоматически сохраняется. Просматривайте, сравнивайте и восстанавливайте любую предыдущую версию.",
    allVersions: "Все версии",
    saveNow: "Сохранить сейчас",
    snapshot: "Снимок",
    changesIn: "Изменения в этой версии",
    stopCompare: "Прекратить сравнение",
    compare: "Сравнить",
    restore: "Восстановить",
    restored: "Восстановлено!",
    comparingWith: "Сравнение с",
    improvement: "Улучшение",
    original: "оригинал",
    current: "текущий",

    heroTagline: "ИИ-конструктор резюме для амбициозных профессионалов",
    heroTitle1: "Создайте выдающееся резюме с ",
    heroTitle2: "ясностью, скоростью",
    heroTitle3: " и уверенностью.",
    heroDesc:
      "DocNova объединяет помощь ИИ, форматирование для ATS и идеальные шаблоны, чтобы ваша следующая заявка была успешной.",
    startBuildingFree: "Начать создание бесплатно",
    seeBuilderInAction: "Посмотреть конструктор в действии",
    usedBy: "Используется 12 000+ соискателями",
    avgSatisfaction: "Средняя оценка 4.9/5",
    resumePreview: "Предпросмотр резюме",
    socialProof1: "Отмечено в Tech Careers",
    socialProof2: "Доверяют удаленные команды",
    socialProof3: "Любимый выбор карьерных коучей",
    socialProof4: "Оценка 4.9/5",
    keyFeatures: "Ключевые особенности",
    featuresTitle1: "Всё необходимое, чтобы ",
    featuresTitle2: "создать лучшее резюме ",
    featuresTitle3: "быстрее.",
    featuresDesc:
      "Шесть мощных инструментов, один плавный рабочий процесс — создано для профессионалов, которым нужны результаты, а не сложности.",
    exploreFeature: "Изучить функцию",

    statActiveUsers: "Активные пользователи",
    statInterviewRate: "Процент интервью",
    statUserRating: "Оценка пользователей",
    statAvgBuildTime: "Ср. время создания",

    demoTagline: "Интерактивное демо ИИ-генератора",
    demoTitle: "Напишите о себе простыми словами — ИИ создаст безупречное резюме.",
    demoDesc:
      "Введите в поле ваш опыт простыми словами, нажмите «Создать» и сразу оцените результат работы искусственного интеллекта.",
    profSummaryTag: "1. Саммари о себе (Summary)",
    profSummaryDesc:
      "Превращение простых заметок в убедительный профессиональный текст для работодателей.",
    expBuilder: "2. Упорядочивание опыта работы",
    expBuilderDesc: "Перетаскивайте места работы мышкой (drag & drop) и получайте подсказки от ИИ.",
    demoInputDefault: "Работал дизайнером 5 лет. Руководил командой, увеличил показатели на 40%.",
    demoOutputDefault:
      "Ведущий продуктовый дизайнер с 5+ годами опыта. Успешный опыт руководства кросс-функциональными командами и повышения вовлеченности пользователей на 40%.",
    demoInputPlaceholder: "Опишите ваш опыт простыми словами...",
    demoGenerateBtn: "Создать (ИИ Улучшение)",
    demoGeneratingBtn: "ИИ Генерирует...",
    demoDragHint: "Перетаскивайте блоки для изменения порядка (Drag & drop):",
    demoSuggestionLabel: "Совет от ИИ:",
    demoSuggestionText:
      "Начинайте пункты резюме с сильных глаголов действий, например «Руководил», «Реализовал», вместо «Был ответственным за».",

    templatesTagline: "Шаблоны",
    templatesHeadline: "Выберите макет, который подходит вашей истории и целевой должности.",

    pricingTagline: "Тарифы",
    pricingTitle:
      "Начните бесплатно и переходите на премиум, когда будете готовы к большему контролю.",
    viewPlans: "Посмотреть тарифы",
    freePlan: "Бесплатно",
    freePlanDesc: "Подготовьте первые работы с 3 бесплатными токенами и попробуйте платформу.",
    proPlan: "Pro",
    proPlanDesc: "Для студентов, которые пишут каждый месяц: курсовые, рефераты и слайды.",
    premiumPlan: "Premium",
    premiumPlanDesc: "Максимальные месячные лимиты для дипломного года и больших объёмов работ.",
    priceFree: "0 UZS",
    pricePro: "39 000 сум",
    pricePremium: "69 000 сум",
    usageLimitTitle: "Лимит исчерпан",
    usageLimitDesc:
      "Вы исчерпали свой бесплатный лимит (1 раз) для этого раздела. Чтобы продолжить без ограничений, приобретите подписку Pro или Premium.",
    upgradeNow: "Обновить сейчас",
    closeBtn: "Закрыть",

    checkoutTitle: "Безопасная оплата",
    checkoutDesc:
      "Выберите свой план и начните пользоваться всеми премиум-функциями DocNova в кратчайшие сроки.",
    orderSummary: "Детали заказа",
    paymentMethod: "Способ оплаты",
    cardNumber: "Номер карты",
    cardHolder: "Владелец карты",
    expiryDate: "Срок действия",
    cvv: "CVV",
    payNow: "Оплатить",
    processing: "Обработка...",
    paymentSuccess: "Оплата прошла успешно!",
    paymentSuccessDesc:
      "Поздравляем, ваш аккаунт обновлен. Теперь вы можете пользоваться всеми премиум-функциями без ограничений.",
    paymentFailed: "Оплата отклонена",
    insufficientFunds:
      "Недостаточно средств на карте. Пожалуйста, пополните счет и попробуйте снова.",
    tryAgain: "Попробовать снова",
    backToDashboard: "Вернуться в панель",

    testimonialsTagline: "Отзывы",
    testimonialsTitle: "Люди доверяют DocNova, когда им нужна ясность под давлением.",
    testimonial1:
      "«Руководство позволило легко преобразовать мой опыт в сильное, современное резюме.»",
    testimonial2:
      "«Я перешел с обычного шаблона и сразу почувствовал себя более уверенно в каждой заявке.»",

    faqTagline: "FAQ",
    faqTitle: "Ответы на вопросы, которые мы слышим чаще всего.",

    ctaTitle: "Готовы создать резюме, которое работает так же усердно, как и вы?",
    ctaDesc:
      "Начните с бесплатной версии, улучшите с помощью ИИ и экспортируйте безупречное резюме, готовое к новым возможностям.",
    getStartedToday: "Начните сегодня",

    footerCopyright: "© 2026 DocNova. Создайте свою следующую главу.",
    footerFeatures: "Особенности",
    footerPricing: "Тарифы",
    footerFAQ: "FAQ",

    featAiWritingTitle: "Быстрое и грамотное написание с ИИ",
    featAiWritingDesc:
      "Напишите короткие заметки о себе — искусственный интеллект превратит их в убедительные, грамотные и профессиональные формулировки.",
    featAiBadge: "ИИ-помощник",
    featAiStatLabel: "ускорение написания",
    featAtsTitle: "100% соответствие требованиям работодателей",
    featAtsDesc:
      "Легко проходит автоматические системы отбора резюме (ATS), которые используют крупные компании и HR-специалисты.",
    featAtsBadge: "HR Стандарт",
    featAtsStatLabel: "проходимость",
    featExportTitle: "Экспорт в PDF и Word в один клик",
    featExportDesc:
      "Скачивайте готовое резюме в идеальном форматировании напрямую в форматах PDF или Word (DOCX) на телефон или компьютер.",
    featExportBadge: "PDF и DOCX",
    featExportStatLabel: "время экспорта",
    featPreviewTitle: "Предпросмотр в реальном времени",
    featPreviewDesc:
      "Смотрите, как ваше резюме обновляется по мере набора текста. Больше никаких догадок — изменения отражаются мгновенно.",
    featPreviewBadge: "Живой просмотр",
    featPreviewStatLabel: "без задержки",
    featTemplatesTitle: "20+ шаблонов для любых профессий",
    featTemplatesDesc:
      "Коллекция красивых и удобных дизайнов для программистов, студентов, преподавателей, врачей и руководителей.",
    featTemplatesBadge: "20+ шаблонов",
    featTemplatesStatLabel: "дизайнов",
    featVersionsTitle: "Неограниченное сохранение резюме",
    featVersionsDesc:
      "Создавайте и сохраняйте отдельные резюме под разные вакансии, легко копируйте и редактируйте в любое время.",
    featVersionsBadge: "Автосохранение",
    featVersionsStatLabel: "вариантов",

    tplModernExecutive: "Современный руководитель",
    tplModernExecutiveDesc: "Четкая иерархия для руководящих и управленческих ролей.",
    tplProductDesigner: "Продуктовый дизайнер",
    tplProductDesignerDesc: "Создано для портфолио и творческих команд.",
    tplStartupOperator: "Стартап-оператор",
    tplStartupOperatorDesc: "Гибкие, быстрые макеты для компаний на стадии роста.",

    faq1Q: "Подходит ли DocNova для тех, кто пишет резюме впервые?",
    faq1A:
      "Да. Конструктор позволяет легко создать первое резюме без опыта в дизайне или написании.",
    faq2Q: "Могу ли я адаптировать одно и то же резюме для разных ролей?",
    faq2A:
      "Конечно. Вы можете дублировать и настраивать разделы для каждой заявки или сохранять несколько версий.",
    faq3Q: "Поддерживаете ли вы экспорт в PDF и Word?",
    faq3A: "Да. Ваше резюме можно экспортировать в PDF или DOCX для отправки рекрутерам.",

    // Nav
    navChat: "AI Chat",
    navTools: "Инструменты",
    navTemplates: "Шаблоны",
    navPricing: "Тарифы",
    navFAQ: "FAQ",

    // Tools Hub
    everythingYouNeed: "Все, что нужно для",
    everythingYouNeedHighlight: "выполнения задач.",
    toolsHubDesc:
      "Единая коллекция инструментов на базе ИИ, генераторов и утилит для повышения вашей продуктивности.",
    searchPlaceholder: "Поиск инструментов, функций или шаблонов...",
    continueWhereLeftOff: "Продолжайте с того места, где остановились",
    allTools: "Все инструменты",
    myFavorites: "Мои избранные ⭐",
    whatAreYouHereToDo: "Что вы хотите сделать?",
    exploreCategories:
      "Исследуйте инструменты по категориям, чтобы найти именно то, что вам нужно.",
    noFavorites: "Пока нет избранных",
    clickHeart: "Нажмите на значок сердечка на любом инструменте, чтобы сохранить его здесь.",
    noToolsFound: "Инструменты не найдены",
    adjustSearch: "Попробуйте изменить поисковый запрос.",
    clearSearch: "Очистить поиск",
    popular: "ПОПУЛЯРНЫЙ",
    proBadge: "ПРО",
    continue: "Продолжить",
    ctrlK: "Ctrl+ K",
    search: "Поиск",

    // Categories
    catEdu: "🎓 Образовательный центр",
    catEduDesc: "Умные инструменты для ускорения обучения и подготовки к тестам.",
    catCareer: "💼 Карьерный центр",
    catCareerDesc: "Все, что вам нужно, чтобы получить должность вашей мечты.",
    catWriting: "✍️ ИИ Писатель",
    catWritingDesc: "Инструменты продуктивности для ускорения вашего рабочего процесса.",
    catUtils: "🛠️ Быстрые утилиты",
    catUtilsDesc: "Удобные инструменты для повседневных задач.",
    catFiles: "📄 Работа с файлами",
    catFilesDesc: "Форматируйте, конвертируйте и управляйте документами.",

    // Tools
    toolIelts: "Пробный тест IELTS",
    toolIeltsDesc: "Полная симуляция IELTS с ИИ-оценкой для всех разделов.",
    toolCefr: "Тест уровня CEFR",
    toolCefrDesc: "Точная оценка уровня владения английским A1-C2.",
    toolSat: "Цифровая практика SAT",
    toolSatDesc: "Пробные экзамены по математике и чтению/письму.",
    toolAiStudy: "ИИ помощник в учебе",
    toolAiStudyDesc: "Создавайте резюме, карточки и тесты из PDF.",
    toolResumeBuilder: "Конструктор резюме",
    toolResumeBuilderDesc: "Создавайте ATS-совместимые резюме за считанные минуты.",
    toolCvAnalyzer: "Анализатор CV",
    toolCvAnalyzerDesc: "ИИ-оценка и предложения по улучшению вашего CV.",
    toolCoverLetter: "ИИ сопроводительное письмо",
    toolCoverLetterDesc:
      "Создавайте индивидуальные сопроводительные письма на основе описаний вакансий.",
    toolInterviewPrep: "ИИ подготовка к интервью",
    toolInterviewPrepDesc: "Пробное интервью с HR и техническими вопросами.",
    toolAiWriterPro: "ИИ Писатель Pro",
    toolAiWriterProDesc: "Мгновенно составляйте черновики писем, отчетов и статей.",
    toolQrGen: "Генератор QR",
    toolQrGenDesc: "Мгновенно создавайте QR-коды из URL или текста.",
    toolPasswordGen: "Генератор паролей",
    toolPasswordGenDesc: "Создавайте надежные и безопасные пароли.",
    toolWordCounter: "Счетчик слов",
    toolWordCounterDesc: "Подсчет слов, символов и времени чтения.",
    toolMergePdf: "Объединить PDF",
    toolMergePdfDesc: "Объедините несколько файлов PDF в один.",
    toolCompressPdf: "Сжать PDF",
    toolCompressPdfDesc: "Уменьшите размер файлов ваших PDF документов.",
    toolPdfToWord: "PDF в Word",
    toolPdfToWordDesc: "Извлекайте текст и конвертируйте PDF в редактируемые форматы.",

    // Filters
    filterResume: "Резюме",
    filterPdf: "PDF",
    filterIelts: "IELTS",
    filterCoverLetter: "Сопроводительное письмо",
    filterAiWriter: "ИИ Писатель",
    filterTranslator: "Переводчик",
    filterGrammar: "Грамматика",
    // Admin Panel & Nav
    adminTitle: "Панель администратора",
    adminSubtitle: "Полная статистика сайта, логи и финансы.",
    adminOnline: "Система онлайн",
    adminTotalUsers: "Всего пользователей",
    adminMrr: "Ежемесячный доход (MRR)",
    adminAiTokens: "Всего токенов ИИ",
    adminActiveSubs: "Активные подписки",
    adminRecentUsers: "Недавние пользователи",
    adminSecurityLogs: "Журнал безопасности",
    adminColUser: "Пользователь",
    adminColRole: "Роль",
    adminColDate: "Дата",
    adminColEvent: "Событие",
    adminColIp: "IP адрес",
    adminNavTelemetry: "Телеметрия",
    adminNavPricing: "Тарифные планы",
    adminNavPromo: "Промокоды",
    adminNavUsers: "Пользователи (CRM)",
    adminExitDashboard: "Вернуться в панель",
    superAdminTitle: "Главный Администратор",
    adminPanelTitle: "Панель Администратора",

    // Dashboard Recent Documents & Statuses
    recentDocsTitle: "Последние документы",
    viewAll: "Смотреть все",
    noDocsTitle: "У вас пока нет документов",
    noDocsDesc: "Создайте свой первый профессиональный документ с помощью ИИ за несколько минут.",
    createNewDoc: "Создать новый документ",
    statusCompleted: "Готово",
    statusInProgress: "В процессе",
    statusDraft: "Черновик",

    // Documents Page
    documentsTitle: "Документы",
    documentsDesc: "Управляйте вашими резюме, заявлениями и документами.",

    // Plans
    planFree: "Бесплатный",
    planPro: "Про (Pro)",
    planPremium: "Премиум (Premium)",

    // AI Tools
    aiToolsTitle: "Центр ИИ-инструментов",
    aiToolsDesc: "Улучшайте документы для карьеры с мощными ИИ-помощниками.",
    toolImproveWriting: "Улучшить текст",
    toolImproveWritingDesc: "Вставьте текст, и ИИ придаст ему профессиональный тон.",
    toolGenSummary: "Создать саммари",
    toolGenSummaryDesc: "Создайте сильное профессиональное резюме о себе.",
    toolGenExp: "Опыт работы",
    toolGenExpDesc: "Превратите простые заметки в сильные пункты резюме.",
    toolGenCover: "Сопроводительное письмо",
    toolGenCoverDesc: "Создайте персонализированное сопроводительное письмо.",
    toolAtsAnalyzer: "ATS Анализатор",
    toolAtsAnalyzerDesc: "Проверьте резюме на соответствие требованиям ATS.",
    toolTranslate: "Профессиональный перевод",
    toolTranslateDesc: "Переводите документы с сохранением делового стиля.",

    // Main Hubs (Landing Page)
    hubCvBuilderTitle: "AI Конструктор резюме (CV)",
    hubCvBuilderDesc:
      "20+ современных шаблонов, удобный редактор и скачивание в PDF или Word в один клик.",
    hubCvBuilderBadge: "Шаблоны резюме",
    hubCvBuilderStat: "20+",
    hubCvBuilderStatLabel: "Дизайнов",
    hubCopilotTitle: "AI Карьерный консультант",
    hubCopilotDesc:
      "Круглосуточный умный помощник: улучшение резюме, поиск работы, подготовка к собеседованию и персональные советы.",
    hubCopilotBadge: "AI Помощник",
    hubCopilotStat: "24/7",
    hubCopilotStatLabel: "Онлайн 24/7",
    hubMockTestTitle: "AI Языковой хаб & Собеседования",
    hubMockTestDesc:
      "Изучение английского, русского и турецкого языков, проверка уровня IELTS/CEFR и тренировка реальных собеседований с ИИ.",
    hubMockTestBadge: "Языки & Интервью",
    hubMockTestStat: "AI",
    hubMockTestStatLabel: "Тесты и анализ",
  },
  en: {
    sidebarDashboard: "Dashboard",
    sidebarStudents: "For Students",
    navStudents: "For Students",
    navHome: "Home",
    navServices: "Services",
    navHelp: "Help",
    navImage: "Upload photo",
    navAiChat: "AI Chat",
    sidebarCoursework: "For Coursework",
    navCoursework: "For Coursework",
    sidebarAcademic: "Academic",
    sidebarAts: "ATS Analyzer",
    sidebarDocuments: "Documents",
    sidebarRefinement: "Refinement",
    sidebarSaved: "Saved Documents",
    sidebarSettings: "Settings & Profile",
    sidebarHelp: "Help & Support",
    topbarSearch: "Search documents...",
    topbarNewDoc: "New Document",
    topbarProfile: "Profile",
    topbarSettings: "Settings",
    topbarHelp: "Help",
    topbarLogout: "Sign out",
    welcomeGreeting: "Welcome",
    welcomeSubtitle:
      "What document will you create today? Build professional documents in minutes with AI.",
    activePlanLabel: "Active Plan",
    aiGenerationsLabel: "AI Generations",
    cvAnalyzerLabel: "CV Analyzer",
    ieltsMocksLabel: "IELTS Mocks",
    quickCreateTitle: "Quick Create",
    toolCoursework: "Coursework Generator",
    toolCourseworkDesc: "Generate structured academic coursework automatically.",
    toolEssay: "Essay / Report Builder",
    toolEssayDesc: "Build compelling essays and detailed reports.",
    toolApplications: "Official Applications",
    toolApplicationsDesc: "Generate official university and workplace application forms.",
    toolSlides: "Coursework-to-Slide",
    toolSlidesDesc: "Generate PPTX presentations from your coursework.",
    toolPlagiarism: "Plagiarism Detector",
    toolPlagiarismDesc: "Scan your documents for plagiarism and AI text.",
    toolResume: "Resume Builder",
    toolResumeDesc: "Create ATS-friendly resumes in minutes.",
    login: "Log in",
    getStarted: "Get Started",
    dashboard: "Dashboard",
    adminPanel: "Admin Panel",
    logout: "Logout",
    backToHome: "Back to home",
    skipToContent: "Skip to content",
    DocNovaFeatures: "DocNova Features",
    aiFeature: "AI Feature",
    aiWritingTitle: "AI-Guided Writing",
    aiWritingDesc:
      "Paste your rough notes and let AI transform them into sharp, tailored resume bullet points that impress recruiters and pass ATS systems.",
    tryExample: "Try an example",
    jobTitle: "Job Title",
    roughNotes: "Your rough notes",
    words: "words",
    improving: "Improving...",
    improveWithAI: "Improve with AI",
    clear: "Clear",
    aiOutput: "AI Output",
    stronger: "+340% stronger",
    copy: "Copy all",
    copied: "Copied!",
    outputPlaceholder: "Your AI-improved bullet points will appear here",
    writingTips: "Writing Tips",
    proTip: "Pro tip",
    proTipText: "Tailor each bullet to the specific job description for 3x higher callback rates.",
    atsFeature: "ATS Feature",
    atsTitle: "ATS-Ready Formatting",
    atsDesc:
      "Paste your resume and instantly see how it performs against Applicant Tracking Systems used by Fortune 500 companies.",
    pasteResume: "Paste Your Resume",
    useSample: "Use sample",
    analyzing: "Analyzing...",
    checkATS: "Check ATS Score",
    reset: "Reset",
    atsPlaceholder: "Paste your full resume text here...",
    atsWaiting: 'Paste your resume and click "Check ATS Score" to see results',
    atsAnalyzing: "Analyzing your resume against 50+ ATS systems...",
    atsScore: "ATS Score",
    needsWork: "Needs Work",
    potentialScore: "Potential score after fixes",
    keywordAnalysis: "Keyword Analysis",
    issuesFound: "Issues Found",
    suggestions: "Suggestions",
    exportFeature: "Export Feature",
    exportTitle: "One-Click Exports",
    exportDesc: "Fill in your details and export a pixel-perfect resume to PDF or DOCX in seconds.",
    exportPDF: "Export PDF",
    exportDOCX: "Export DOCX",
    personalInfo: "Personal Info",
    fullName: "Full Name",
    email: "Email",
    phone: "Phone",
    profSummary: "Professional Summary",
    experience: "Experience",
    company: "Company",
    role: "Role",
    period: "Period",
    skillsEdu: "Skills & Education",
    skills: "Skills (comma separated)",
    education: "Education",
    liveFeature: "Live Feature",
    previewTitle: "Real-Time Preview",
    previewDesc: "Edit your resume on the left and watch it update instantly on the right.",
    personal: "Personal",
    skillsTab: "Skills",
    position: "Position",
    bulletPoints: "Bullet points",
    summary: "Summary",
    yourName: "Your Name",
    templatesFeature: "Templates",
    templatesTitle: "Premium Templates",
    templatesDesc:
      "Choose from 20+ professionally designed templates crafted for specific industries.",
    preview: "Preview",
    useThis: "Use this",
    selected: "Selected!",
    templateSelected: "✓ Template Selected",
    versionsFeature: "History",
    versionsTitle: "Version History",
    versionsDesc:
      "Every change is automatically saved. Browse, preview, compare, and restore any previous version.",
    allVersions: "All Versions",
    saveNow: "Save now",
    snapshot: "Snapshot",
    changesIn: "Changes in this version",
    stopCompare: "Stop compare",
    compare: "Compare",
    restore: "Restore",
    restored: "Restored!",
    comparingWith: "Comparing with",
    improvement: "Improvement",
    original: "original",
    current: "current",

    heroTagline: "AI-powered document platform for ambitious professionals",
    heroTitle1: "Build a standout resume with ",
    heroTitle2: "clarity, speed,",
    heroTitle3: " and confidence.",
    heroDesc:
      "DocNova combines AI guidance, ATS-ready formatting, and polished templates so your next application feels effortless.",
    startBuildingFree: "Start building for free",
    seeBuilderInAction: "See the builder in action",
    usedBy: "Used by 12k+ job seekers",
    avgSatisfaction: "4.9/5 average satisfaction",
    resumePreview: "Resume preview",
    socialProof1: "Featured in Tech Careers",
    socialProof2: "Trusted by remote teams",
    socialProof3: "Loved by career coaches",
    socialProof4: "Rated 4.9/5",
    keyFeatures: "Key features",
    featuresTitle1: "Everything you need to ",
    featuresTitle2: "ship a better resume ",
    featuresTitle3: "faster.",
    featuresDesc:
      "Six powerful tools, one seamless workflow — built for professionals who want results, not complexity.",
    exploreFeature: "Explore feature",

    statActiveUsers: "Active users",
    statInterviewRate: "Interview rate",
    statUserRating: "User rating",
    statAvgBuildTime: "Avg. build time",

    demoTagline: "Interactive Resume Builder Demo",
    demoTitle: "Write simply about yourself — let AI polish it into a perfect resume.",
    demoDesc:
      "Type your background in plain words below, hit 'Generate', and watch the AI instantly transform it.",
    profSummaryTag: "1. Professional Summary",
    profSummaryDesc: "Turn rough notes into strong, recruiter-ready bullet points.",
    expBuilder: "2. Experience Organizer",
    expBuilderDesc: "Drag & drop your past roles to reorder and get instant AI recommendations.",
    demoInputDefault:
      "Worked as a product designer for 5 years. Managed teams, improved engagement by 40%.",
    demoOutputDefault:
      "Highly motivated Product Designer with 5+ years of experience building scalable design systems and improving user engagement by 40%. Proven track record of leading cross-functional teams.",
    demoInputPlaceholder: "Describe your experience in plain words...",
    demoGenerateBtn: "Generate (AI Polish)",
    demoGeneratingBtn: "AI Generating...",
    demoDragHint: "Drag and drop items to reorder experience:",
    demoSuggestionLabel: "AI Suggestion:",
    demoSuggestionText:
      "Start bullet points with strong action verbs like 'Spearheaded' or 'Architected' instead of 'Responsible for'.",

    templatesTagline: "Templates",
    templatesHeadline: "Choose a layout that fits your story and your target role.",

    pricingTagline: "Pricing preview",
    pricingTitle: "Start free and upgrade when you are ready for more control.",
    viewPlans: "View plans",
    freePlan: "Free",
    freePlanDesc: "Try the platform and finish your first papers with 3 free tokens.",
    proPlan: "Pro",
    proPlanDesc: "For students who write every month: coursework, essays and slides.",
    premiumPlan: "Premium",
    premiumPlanDesc: "The highest monthly limits for your thesis year and heavy workloads.",
    priceFree: "0 UZS",
    pricePro: "39,000 UZS",
    pricePremium: "69,000 UZS",
    usageLimitTitle: "Usage limit reached",
    usageLimitDesc:
      "You have used your free limit (1 time) for this tool. To continue without restrictions, please upgrade to a Pro or Premium subscription.",
    upgradeNow: "Upgrade now",
    closeBtn: "Close",

    checkoutTitle: "Secure Checkout",
    checkoutDesc: "Complete your purchase and start using all DocNova premium features instantly.",
    orderSummary: "Order Summary",
    paymentMethod: "Payment Method",
    cardNumber: "Card Number",
    cardHolder: "Cardholder Name",
    expiryDate: "Expiry Date (MM/YY)",
    cvv: "CVV",
    payNow: "Complete Payment",
    processing: "Processing...",
    paymentSuccess: "Payment Successful!",
    paymentSuccessDesc:
      "Congratulations, your account has been upgraded. You can now use all premium features without limits.",
    paymentFailed: "Payment Declined",
    insufficientFunds: "Insufficient funds on your card. Please top up your account and try again.",
    tryAgain: "Try again",
    backToDashboard: "Back to dashboard",

    testimonialsTagline: "Testimonials",
    testimonialsTitle: "People trust DocNova when they need clarity under pressure.",
    testimonial1:
      "“The guidance made it easy to translate my experience into a strong, modern resume.”",
    testimonial2:
      "“I switched from a generic template and felt immediately more confident in every application.”",

    faqTagline: "FAQ",
    faqTitle: "Answers to the questions we hear most.",

    ctaTitle: "Ready to build a resume that works as hard as you do?",
    ctaDesc:
      "Start with a free build, refine with AI, and export a polished resume that feels ready for the next opportunity.",
    getStartedToday: "Get started today",

    footerCopyright: "© 2026 DocNova. Build your next chapter.",
    footerFeatures: "Features",
    footerPricing: "Pricing",
    footerFAQ: "FAQ",

    featAiWritingTitle: "Fast & Smart AI Writing",
    featAiWritingDesc:
      "Turn rough notes into sharp, tailored bullet points. Our AI understands context, tone, and industry standards to make your experience shine.",
    featAiBadge: "AI Powered",
    featAiStatLabel: "faster writing",
    featAtsTitle: "100% Recruiter & ATS Ready",
    featAtsDesc:
      "Built to pass company applicant tracking systems (ATS) smoothly and reduce the chance of rejection.",
    featAtsBadge: "ATS Certified",
    featAtsStatLabel: "pass rate",
    featExportTitle: "One-click exports",
    featExportDesc:
      "Export polished resumes in PDF or DOCX without losing your layout. Pixel-perfect rendering across all formats so your resume looks great everywhere.",
    featExportBadge: "PDF & DOCX",
    featExportStatLabel: "export time",
    featPreviewTitle: "Real-time preview",
    featPreviewDesc:
      "See your resume update live as you type. No more guessing how the final version will look — your changes are reflected instantly in a recruiter-view mode.",
    featPreviewBadge: "Live Preview",
    featPreviewStatLabel: "update delay",
    featTemplatesTitle: "Premium templates",
    featTemplatesDesc:
      "Choose from a curated library of professionally designed templates. Each one is crafted for a specific industry, role level, and visual style.",
    featTemplatesBadge: "20+ Templates",
    featTemplatesStatLabel: "designs",
    featVersionsTitle: "Unlimited Resume Versions",
    featVersionsDesc:
      "Keep multiple versions of your resume for different roles. Duplicate, branch, and compare — so you can always go back to a version that worked.",
    featVersionsBadge: "Auto-saved",
    featVersionsStatLabel: "versions",

    tplModernExecutive: "Modern Executive",
    tplModernExecutiveDesc: "Clean hierarchy for leadership and management roles.",
    tplProductDesigner: "Product Designer",
    tplProductDesignerDesc: "Built for product portfolios and creative teams.",
    tplStartupOperator: "Startup Operator",
    tplStartupOperatorDesc: "Flexible, fast-moving layouts for growth-stage companies.",

    faq1Q: "Is DocNova suitable for first-time document creators?",
    faq1A:
      "Yes. The guided builder makes it easy to create your first resume without needing design or writing experience.",
    faq2Q: "Can I tailor the same resume for different roles?",
    faq2A:
      "Absolutely. You can duplicate and adjust sections for each application or save multiple versions in one workspace.",
    faq3Q: "Do you support export to PDF and Word?",
    faq3A:
      "Yes. Your resume can be exported to PDF or DOCX for sharing with recruiters and hiring teams.",

    // Nav
    navChat: "AI Chat",
    navTools: "Tools",
    navTemplates: "Templates",
    navPricing: "Pricing",
    navFAQ: "FAQ",

    // Tools Hub
    everythingYouNeed: "Everything you need to",
    everythingYouNeedHighlight: "get things done.",
    toolsHubDesc:
      "A unified collection of AI-powered tools, generators, and utilities to boost your productivity.",
    searchPlaceholder: "Search for tools, features, or templates...",
    continueWhereLeftOff: "Continue Where You Left Off",
    allTools: "All Tools",
    myFavorites: "My Favorites ⭐",
    whatAreYouHereToDo: "What Are You Here To Do?",
    exploreCategories: "Explore tools by category to find exactly what you need.",
    noFavorites: "No favorites yet",
    clickHeart: "Click the heart icon on any tool to save it here.",
    noToolsFound: "No tools found",
    adjustSearch: "Try adjusting your search query.",
    clearSearch: "Clear search",
    popular: "POPULAR",
    proBadge: "PRO",
    continue: "Continue",
    ctrlK: "Ctrl+ K",
    search: "Search",

    // Categories
    catEdu: "🎓 Education Hub",
    catEduDesc: "Smart tools to accelerate your learning and test prep.",
    catCareer: "💼 Career Hub",
    catCareerDesc: "Everything you need to land your next dream role.",
    catWriting: "✍️ AI Writing",
    catWritingDesc: "Productivity tools to accelerate your workflow.",
    catUtils: "🛠️ Quick Utilities",
    catUtilsDesc: "Handy tools for everyday tasks.",
    catFiles: "📄 Work With Files",
    catFilesDesc: "Format, convert, and manage documents.",

    // Tools
    toolIelts: "IELTS Mock Test",
    toolIeltsDesc: "Full IELTS simulation with AI scoring for all sections.",
    toolCefr: "CEFR Level Test",
    toolCefrDesc: "Accurate A1-C2 English proficiency assessment.",
    toolSat: "SAT Digital Practice",
    toolSatDesc: "Mock exams for Math and Reading/Writing.",
    toolAiStudy: "AI Study Assistant",
    toolAiStudyDesc: "Generate summaries, flashcards & quizzes from PDF.",
    toolResumeBuilder: "Resume Builder",
    toolResumeBuilderDesc: "Create ATS-friendly resumes in minutes.",
    toolCvAnalyzer: "CV Analyzer",
    toolCvAnalyzerDesc: "AI scoring and improvement suggestions for your CV.",
    toolCoverLetter: "Cover Letter AI",
    toolCoverLetterDesc: "Generate tailored cover letters based on job descriptions.",
    toolInterviewPrep: "Interview Prep AI",
    toolInterviewPrepDesc: "Mock interview with HR and technical questions.",
    toolAiWriterPro: "AI Writer Pro",
    toolAiWriterProDesc: "Draft emails, reports, and articles instantly.",
    toolQrGen: "QR Generator",
    toolQrGenDesc: "Create QR codes from URLs or text instantly.",
    toolPasswordGen: "Password Gen",
    toolPasswordGenDesc: "Generate strong and secure passwords.",
    toolWordCounter: "Word Counter",
    toolWordCounterDesc: "Count words, characters, and reading time.",
    toolMergePdf: "Merge PDF",
    toolMergePdfDesc: "Combine multiple PDF files into one.",
    toolCompressPdf: "Compress PDF",
    toolCompressPdfDesc: "Reduce file size of your PDF documents.",
    toolPdfToWord: "PDF to Word",
    toolPdfToWordDesc: "Extract text and convert PDF to editable formats.",

    // Filters
    filterResume: "Resume",
    filterPdf: "PDF",
    filterIelts: "IELTS",
    filterCoverLetter: "Cover Letter",
    filterAiWriter: "AI Writer",
    filterTranslator: "Translator",
    filterGrammar: "Grammar",
    // Admin Panel & Nav
    adminTitle: "Admin Dashboard",
    adminSubtitle: "Full site telemetry, logs, and financials.",
    adminOnline: "System Online",
    adminTotalUsers: "Total Users",
    adminMrr: "Monthly Revenue (MRR)",
    adminAiTokens: "Total AI Tokens",
    adminActiveSubs: "Active Subscriptions",
    adminRecentUsers: "Recent Users",
    adminSecurityLogs: "Security Logs",
    adminColUser: "User",
    adminColRole: "Role",
    adminColDate: "Date",
    adminColEvent: "Event",
    adminColIp: "IP Address",
    adminNavTelemetry: "Telemetry",
    adminNavPricing: "Pricing Engine",
    adminNavPromo: "Promo Codes",
    adminNavUsers: "Users (CRM)",
    adminExitDashboard: "Exit to Dashboard",
    superAdminTitle: "Super Admin",
    adminPanelTitle: "Admin Panel",

    // Dashboard Recent Documents & Statuses
    recentDocsTitle: "Recent Documents",
    viewAll: "View All",
    noDocsTitle: "No documents yet",
    noDocsDesc: "Create your first professional document with AI in minutes.",
    createNewDoc: "Create New Document",
    statusCompleted: "Completed",
    statusInProgress: "In Progress",
    statusDraft: "Draft",

    // Documents Page
    documentsTitle: "Documents",
    documentsDesc: "Manage your resumes, applications, and documents.",

    // Plans
    planFree: "Free",
    planPro: "Pro",
    planPremium: "Premium",

    // AI Tools
    aiToolsTitle: "AI Tools Center",
    aiToolsDesc: "Supercharge your career documents with powerful AI assistants.",
    toolImproveWriting: "Improve Writing",
    toolImproveWritingDesc: "Paste text and AI improves its professional tone.",
    toolGenSummary: "Generate Summary",
    toolGenSummaryDesc: "Generate a strong professional summary.",
    toolGenExp: "Generate Experience",
    toolGenExpDesc: "Turn simple notes into strong resume bullets.",
    toolGenCover: "Generate Cover Letter",
    toolGenCoverDesc: "Generate a personalized cover letter.",
    toolAtsAnalyzer: "ATS Analyzer",
    toolAtsAnalyzerDesc: "Analyze your resume against ATS requirements.",
    toolTranslate: "Translate",
    toolTranslateDesc: "Translate documents preserving professional tone.",

    // Main Hubs (Landing Page)
    hubCvBuilderTitle: "AI CV & Resume Builder",
    hubCvBuilderDesc:
      "Professional resume builder with 20+ templates, live editor, and one-click PDF/Word export.",
    hubCvBuilderBadge: "Resume Templates",
    hubCvBuilderStat: "20+",
    hubCvBuilderStatLabel: "Templates",
    hubCopilotTitle: "Nova AI Career Copilot",
    hubCopilotDesc:
      "24/7 intelligent career assistant: resume reviews, job search guidance, and interview tips.",
    hubCopilotBadge: "AI Assistant",
    hubCopilotStat: "24/7",
    hubCopilotStatLabel: "Live Support",
    hubMockTestTitle: "AI Languages & Mock Interview Hub",
    hubMockTestDesc:
      "English, Russian, and Turkish language prep, IELTS/CEFR tests, and AI-powered job interview practice.",
    hubMockTestBadge: "Languages & Mocks",
    hubMockTestStat: "AI",
    hubMockTestStatLabel: "Analysis & Tests",
  },
  tr: {
    sidebarDashboard: "Gösterge Paneli",
    sidebarStudents: "Öğrenciler için",
    navStudents: "Öğrenciler için",
    navHome: "Ana sayfa",
    navServices: "Hizmetler",
    navHelp: "Yardım",
    navImage: "Fotoğraf yükle",
    navAiChat: "AI Sohbet",
    sidebarCoursework: "Dönem Ödevi / Tez İçin",
    navCoursework: "Dönem Ödevi İçin",
    sidebarAcademic: "Akademik",
    sidebarAts: "ATS Analizörü",
    sidebarDocuments: "Belgeler",
    sidebarRefinement: "Düzenleme",
    sidebarSaved: "Kaydedilen Belgeler",
    sidebarSettings: "Ayarlar ve Profil",
    sidebarHelp: "Yardım ve Destek",
    topbarSearch: "Belgelerde ara...",
    topbarNewDoc: "Yeni Belge",
    topbarProfile: "Profil",
    topbarSettings: "Ayarlar",
    topbarHelp: "Yardım",
    topbarLogout: "Çıkış Yap",
    welcomeGreeting: "Hoş geldiniz",
    welcomeSubtitle:
      "Bugün hangi belgeyi oluşturacaksınız? Yapay zeka ile dakikalar içinde profesyonel belgeler hazırlayın.",
    activePlanLabel: "Aktif Plan",
    aiGenerationsLabel: "Yapay Zeka Üretimleri",
    cvAnalyzerLabel: "CV Analizörü",
    ieltsMocksLabel: "IELTS Denemeleri",
    quickCreateTitle: "Hızlı Oluştur",
    toolCoursework: "Ders İşi Oluşturucu",
    toolCourseworkDesc: "Otomatik olarak yapılandırılmış akademik ödevler oluşturun.",
    toolEssay: "Makale / Rapor Oluşturucu",
    toolEssayDesc: "Etkileyici makaleler ve ayrıntılı raporlar oluşturun.",
    toolApplications: "Resmi Başvurular",
    toolApplicationsDesc: "Üniversite ve iş yeri için resmi başvuru formları oluşturun.",
    toolSlides: "Ödevden Slayta",
    toolSlidesDesc: "Ders ödevinizden PPTX sunumları oluşturun.",
    toolPlagiarism: "İntihal Tespiti",
    toolPlagiarismDesc: "Belgelerinizi intihal ve yapay zeka metni açısından tarayın.",
    toolResume: "Özgeçmiş Oluşturucu",
    toolResumeDesc: "Dakikalar içinde ATS dostu özgeçmişler oluşturun.",
    login: "Giriş yap",
    getStarted: "Başla",
    dashboard: "Gösterge paneli",
    adminPanel: "Yönetici paneli",
    logout: "Çıkış",
    backToHome: "Ana sayfaya dön",
    skipToContent: "İçeriğe geç",
    DocNovaFeatures: "DocNova Özellikleri",
    aiFeature: "AI Özelliği",
    aiWritingTitle: "AI Destekli Yazım",
    aiWritingDesc:
      "Taslak notlarınızı yapıştırın ve AI'nın bunları işe alım uzmanlarını etkileyen ve ATS sistemlerinden geçen keskin, özelleştirilmiş özgeçmiş maddelerine dönüştürmesine izin verin.",
    tryExample: "Örnek deneyin",
    jobTitle: "İş Unvanı",
    roughNotes: "Taslak notlarınız",
    words: "kelime",
    improving: "İyileştiriliyor...",
    improveWithAI: "AI ile İyileştir",
    clear: "Temizle",
    aiOutput: "AI Çıktısı",
    stronger: "+340% daha güçlü",
    copy: "Tümünü kopyala",
    copied: "Kopyalandı!",
    outputPlaceholder: "AI tarafından iyileştirilen maddeler burada görünecek",
    writingTips: "Yazım İpuçları",
    proTip: "Profesyonel ipucu",
    proTipText:
      "Geri arama oranlarını 3 kat artırmak için her maddeyi iş ilanına göre özelleştirin.",
    atsFeature: "ATS Özelliği",
    atsTitle: "ATS Uyumlu Biçimlendirme",
    atsDesc:
      "Özgeçmişinizi yapıştırın ve Fortune 500 şirketlerinin kullandığı Aday Takip Sistemlerine karşı nasıl performans gösterdiğini anında görün.",
    pasteResume: "Özgeçmişinizi Yapıştırın",
    useSample: "Örnek kullan",
    analyzing: "Analiz ediliyor...",
    checkATS: "ATS Puanını Kontrol Et",
    reset: "Sıfırla",
    atsPlaceholder: "Özgeçmişinizin tam metnini buraya yapıştırın...",
    atsWaiting: 'Özgeçmişinizi yapıştırın ve "ATS Puanını Kontrol Et"e tıklayın',
    atsAnalyzing: "Özgeçmişiniz 50+ ATS sistemine karşı analiz ediliyor...",
    atsScore: "ATS Puanı",
    needsWork: "İyileştirme Gerekli",
    potentialScore: "Düzeltmelerden sonra potansiyel puan",
    keywordAnalysis: "Anahtar Kelime Analizi",
    issuesFound: "Sorunlar Bulundu",
    suggestions: "Öneriler",
    exportFeature: "Dışa Aktarma",
    exportTitle: "Tek Tıkla Dışa Aktarma",
    exportDesc: "Bilgilerinizi doldurun ve saniyeler içinde PDF veya DOCX olarak dışa aktarın.",
    exportPDF: "PDF Dışa Aktar",
    exportDOCX: "DOCX Dışa Aktar",
    personalInfo: "Kişisel Bilgiler",
    fullName: "Ad Soyad",
    email: "E-posta",
    phone: "Telefon",
    profSummary: "Profesyonel Özet",
    experience: "Deneyim",
    company: "Şirket",
    role: "Pozisyon",
    period: "Dönem",
    skillsEdu: "Beceriler ve Eğitim",
    skills: "Beceriler (virgülle ayrılmış)",
    education: "Eğitim",
    liveFeature: "Canlı Özellik",
    previewTitle: "Gerçek Zamanlı Önizleme",
    previewDesc: "Özgeçmişinizi solda düzenleyin ve sağda anında güncellendiğini izleyin.",
    personal: "Kişisel",
    skillsTab: "Beceriler",
    position: "Pozisyon",
    bulletPoints: "Madde işaretleri",
    summary: "Özet",
    yourName: "Adınız",
    templatesFeature: "Şablonlar",
    templatesTitle: "Premium Şablonlar",
    templatesDesc:
      "Belirli sektörler için tasarlanmış 20'den fazla profesyonel şablon arasından seçin.",
    preview: "Önizleme",
    useThis: "Bunu kullan",
    selected: "Seçildi!",
    templateSelected: "✓ Şablon Seçildi",
    versionsFeature: "Geçmiş",
    versionsTitle: "Sürüm Geçmişi",
    versionsDesc:
      "Her değişiklik otomatik olarak kaydedilir. Herhangi bir önceki sürümü göz atın, önizleyin ve geri yükleyin.",
    allVersions: "Tüm Sürümler",
    saveNow: "Şimdi kaydet",
    snapshot: "Anlık görüntü",
    changesIn: "Bu sürümdeki değişiklikler",
    stopCompare: "Karşılaştırmayı durdur",
    compare: "Karşılaştır",
    restore: "Geri yükle",
    restored: "Geri yüklendi!",
    comparingWith: "Karşılaştırma",
    improvement: "İyileştirme",
    original: "orijinal",
    current: "geçerli",

    heroTagline: "Hırslı profesyoneller için yapay zeka destekli özgeçmiş oluşturucu",
    heroTitle1: "Öne çıkan bir özgeçmişi ",
    heroTitle2: "netlik, hız,",
    heroTitle3: " ve özgüvenle oluşturun.",
    heroDesc:
      "DocNova, sonraki başvurunuzun zahmetsiz hissettirmesi için AI rehberliğini, ATS'ye hazır biçimlendirmeyi ve cilalı şablonları birleştirir.",
    startBuildingFree: "Ücretsiz oluşturmaya başlayın",
    seeBuilderInAction: "Oluşturucuyu iş başında görün",
    usedBy: "12,000'den fazla iş arayan tarafından kullanılıyor",
    avgSatisfaction: "4.9/5 ortalama memnuniyet",
    resumePreview: "Özgeçmiş önizlemesi",
    socialProof1: "Tech Careers'ta öne çıktı",
    socialProof2: "Uzaktan ekiplerin güvendiği",
    socialProof3: "Kariyer koçları tarafından sevilen",
    socialProof4: "4.9/5 puan aldı",
    keyFeatures: "Temel özellikler",
    featuresTitle1: "Daha iyi bir özgeçmişi ",
    featuresTitle2: "daha hızlı oluşturmak ",
    featuresTitle3: "için ihtiyacınız olan her şey.",
    featuresDesc:
      "Altı güçlü araç, tek bir kesintisiz iş akışı — karmaşıklık değil sonuç isteyen profesyoneller için tasarlandı.",
    exploreFeature: "Özelliği keşfet",

    statActiveUsers: "Aktif kullanıcılar",
    statInterviewRate: "Mülakat oranı",
    statUserRating: "Kullanıcı puanı",
    statAvgBuildTime: "Ort. oluşturma süresi",

    demoTagline: "İnteraktif Özgeçmiş Demosu",
    demoTitle:
      "Kendinizi sade kelimelerle anlatın — yapay zeka kusursuz bir özgeçmişe dönüştürsün.",
    demoDesc:
      "Aşağıdaki alana deneyiminizi yazın, 'Oluştur'a tıklayın ve yapay zekanın sonucunu anında görün.",
    profSummaryTag: "1. Profesyonel Özet (Summary)",
    profSummaryDesc: "Basit notları işverenlerin dikkatini çekecek güçlü cümlelere dönüştürün.",
    expBuilder: "2. Deneyim Sıralama",
    expBuilderDesc:
      "İş deneyimlerinizi sürükleyip bırakarak düzenleyin ve yapay zeka tavsiyeleri alın.",
    demoInputDefault:
      "5 yıl boyunca ürün tasarımcısı olarak çalıştım. Ekibi yönettim ve kullanıcı etkileşimini %40 artırdım.",
    demoOutputDefault:
      "Ölçeklenebilir tasarım sistemleri kurma ve kullanıcı etkileşimini %40 artırma konusunda 5+ yıllık deneyime sahip Kıdemli Ürün Tasarımcısı.",
    demoInputPlaceholder: "Deneyiminizi sade kelimelerle yazın...",
    demoGenerateBtn: "Oluştur (AI İyileştirme)",
    demoGeneratingBtn: "AI Oluşturuyor...",
    demoDragHint: "Deneyimleri yeniden sıralamak için sürükleyip bırakın (Drag & drop):",
    demoSuggestionLabel: "AI Tavsiyesi:",
    demoSuggestionText:
      "Maddeleri 'Sorumluydum' yerine 'Yönettim', 'Geliştirdim' gibi güçlü eylem fiilleriyle başlatın.",

    templatesTagline: "Şablonlar",
    templatesHeadline: "Hikayenize ve hedef rolünüze uyan bir düzen seçin.",

    pricingTagline: "Fiyatlandırma",
    pricingTitle: "Ücretsiz başlayın ve daha fazla kontrole hazır olduğunuzda yükseltin.",
    viewPlans: "Planları görüntüle",
    freePlan: "Ücretsiz",
    freePlanDesc: "3 ücretsiz token ile ilk ödevlerinizi hazırlayın ve platformu deneyin.",
    proPlan: "Pro",
    proPlanDesc: "Her ay düzenli yazan öğrenciler için: dönem ödevi, rapor ve sunumlar.",
    premiumPlan: "Premium",
    premiumPlanDesc: "Tez yılı ve yoğun iş yükü için en yüksek aylık limitler.",
    priceFree: "0 UZS",
    pricePro: "39.000 UZS",
    pricePremium: "69.000 UZS",
    usageLimitTitle: "Kullanım sınırı aşıldı",
    usageLimitDesc:
      "Bu araç için ücretsiz sınırınızı (1 kez) kullandınız. Kısıtlama olmadan devam etmek için lütfen Pro veya Premium aboneliğine yükseltin.",
    upgradeNow: "Şimdi yükselt",
    closeBtn: "Kapat",

    checkoutTitle: "Güvenli Ödeme",
    checkoutDesc:
      "Satın alma işleminizi tamamlayın ve DocNova premium özelliklerini anında kullanmaya başlayın.",
    orderSummary: "Sipariş Özeti",
    paymentMethod: "Ödeme Yöntemi",
    cardNumber: "Kart Numarası",
    cardHolder: "Kart Sahibinin Adı",
    expiryDate: "Son Kullanma Tarihi (AA/YY)",
    cvv: "CVV",
    payNow: "Ödemeyi Tamamla",
    processing: "İşleniyor...",
    paymentSuccess: "Ödeme Başarılı!",
    paymentSuccessDesc:
      "Tebrikler, hesabınız yükseltildi. Artık tüm premium özellikleri sınırsızca kullanabilirsiniz.",
    paymentFailed: "Ödeme Reddedildi",
    insufficientFunds:
      "Kartınızda yetersiz bakiye. Lütfen hesabınıza para yükleyip tekrar deneyin.",
    tryAgain: "Tekrar dene",
    backToDashboard: "Gösterge paneline dön",

    testimonialsTagline: "Görüşler",
    testimonialsTitle: "İnsanlar baskı altında netliğe ihtiyaç duyduklarında DocNova'e güvenirler.",
    testimonial1: "“Rehberlik, deneyimimi güçlü, modern bir özgeçmişe dönüştürmeyi kolaylaştırdı.”",
    testimonial2:
      "“Genel bir şablondan geçiş yaptım ve her başvuruda hemen daha güvende hissettim.”",

    faqTagline: "SSS",
    faqTitle: "En çok duyduğumuz soruların cevapları.",

    ctaTitle: "Sizin kadar sıkı çalışan bir özgeçmiş oluşturmaya hazır mısınız?",
    ctaDesc:
      "Ücretsiz bir oluşturma ile başlayın, yapay zeka ile geliştirin ve bir sonraki fırsata hazır hisseden cilalı bir özgeçmişi dışa aktarın.",
    getStartedToday: "Bugün başlayın",

    footerCopyright: "© 2026 DocNova. Bir sonraki bölümünüzü oluşturun.",
    footerFeatures: "Özellikler",
    footerPricing: "Fiyatlandırma",
    footerFAQ: "SSS",

    featAiWritingTitle: "AI ile Hızlı ve Doğru Yazım",
    featAiWritingDesc:
      "Taslak notları keskin, kişiselleştirilmiş maddelere dönüştürün. Yapay zekamız, deneyiminizin parlaması için bağlamı, tonu ve endüstri standartlarını anlar.",
    featAiBadge: "Yapay Zeka Destekli",
    featAiStatLabel: "daha hızlı yazım",
    featAtsTitle: "ATS ve İK Uyumlu Format",
    featAtsDesc:
      "Yapılandırılmış, taranabilir ve aday takip sistemleriyle uyumlu kalın. Her düzen, Fortune 500 şirketleri tarafından kullanılan en iyi ATS platformlarına karşı test edilir.",
    featAtsBadge: "ATS Onaylı",
    featAtsStatLabel: "geçiş oranı",
    featExportTitle: "Tek Tıkla İndirme",
    featExportDesc:
      "Cilalı özgeçmişleri düzeninizi kaybetmeden PDF veya DOCX olarak dışa aktarın. Tüm formatlarda piksel mükemmelliğinde işleme.",
    featExportBadge: "PDF ve DOCX",
    featExportStatLabel: "dışa aktarma süresi",
    featPreviewTitle: "Gerçek zamanlı önizleme",
    featPreviewDesc:
      "Yazarken özgeçmişinizin canlı olarak güncellendiğini görün. Son sürümün nasıl görüneceğini tahmin etmeye gerek yok.",
    featPreviewBadge: "Canlı Önizleme",
    featPreviewStatLabel: "güncelleme gecikmesi",
    featTemplatesTitle: "Premium şablonlar",
    featTemplatesDesc:
      "Profesyonelce tasarlanmış şablonlardan oluşan bir kütüphaneden seçim yapın. Her biri belirli bir sektör için hazırlanmıştır.",
    featTemplatesBadge: "20+ Şablon",
    featTemplatesStatLabel: "tasarımlar",
    featVersionsTitle: "Sınırsız Özgeçmiş Kaydetme",
    featVersionsDesc:
      "Farklı roller için özgeçmişinizin birden fazla sürümünü saklayın. Çoğaltın, dallandırın ve karşılaştırın.",
    featVersionsBadge: "Otomatik kaydedilen",
    featVersionsStatLabel: "sürümler",

    tplModernExecutive: "Modern Yönetici",
    tplModernExecutiveDesc: "Liderlik ve yönetim rolleri için temiz hiyerarşi.",
    tplProductDesigner: "Ürün Tasarımcısı",
    tplProductDesignerDesc: "Ürün portföyleri ve yaratıcı ekipler için tasarlandı.",
    tplStartupOperator: "Startup Operatörü",
    tplStartupOperatorDesc:
      "Büyüme aşamasındaki şirketler için esnek, hızlı hareket eden düzenler.",

    faq1Q: "DocNova ilk kez özgeçmiş yazanlar için uygun mu?",
    faq1A:
      "Evet. Rehberli oluşturucu, tasarım veya yazma deneyimine ihtiyaç duymadan ilk özgeçmişinizi oluşturmayı kolaylaştırır.",
    faq2Q: "Aynı özgeçmişi farklı roller için uyarlayabilir miyim?",
    faq2A:
      "Kesinlikle. Her uygulama için bölümleri çoğaltabilir ve ayarlayabilir veya birden fazla sürümü kaydedebilirsiniz.",
    faq3Q: "PDF ve Word'e dışa aktarmayı destekliyor musunuz?",
    faq3A:
      "Evet. Özgeçmişiniz işe alım uzmanlarıyla paylaşılmak üzere PDF veya DOCX olarak dışa aktarılabilir.",

    // Nav
    navChat: "AI Chat",
    navTools: "Araçlar",
    navTemplates: "Şablonlar",
    navPricing: "Fiyatlandırma",
    navFAQ: "SSS",

    // Tools Hub
    everythingYouNeed: "İşleri halletmek için",
    everythingYouNeedHighlight: "ihtiyacınız olan her şey.",
    toolsHubDesc:
      "Üretkenliğinizi artırmak için yapay zeka destekli araçlar, oluşturucular ve yardımcı programların birleşik koleksiyonu.",
    searchPlaceholder: "Araçları, özellikleri veya şablonları arayın...",
    continueWhereLeftOff: "Kaldığınız Yerden Devam Edin",
    allTools: "Tüm Araçlar",
    myFavorites: "Favorilerim ⭐",
    whatAreYouHereToDo: "Burada Ne Yapmak İstiyorsunuz?",
    exploreCategories:
      "Tam olarak ihtiyacınız olanı bulmak için araçları kategoriye göre keşfedin.",
    noFavorites: "Henüz favori yok",
    clickHeart: "Buraya kaydetmek için herhangi bir aracın kalp simgesine tıklayın.",
    noToolsFound: "Araç bulunamadı",
    adjustSearch: "Arama sorgunuzu ayarlamayı deneyin.",
    clearSearch: "Aramayı temizle",
    popular: "POPÜLER",
    proBadge: "PRO",
    continue: "Devam et",
    ctrlK: "Ctrl+ K",
    search: "Arama",

    // Categories
    catEdu: "🎓 Eğitim Merkezi",
    catEduDesc: "Öğreniminizi ve test hazırlığınızı hızlandırmak için akıllı araçlar.",
    catCareer: "💼 Kariyer Merkezi",
    catCareerDesc: "Bir sonraki hayalinizdeki rolü elde etmek için ihtiyacınız olan her şey.",
    catWriting: "✍️ İleri Düzey Yazım",
    catWritingDesc: "İş akışınızı hızlandırmak için üretkenlik araçları.",
    catUtils: "🛠️ Hızlı Araçlar",
    catUtilsDesc: "Günlük görevler için kullanışlı araçlar.",
    catFiles: "📄 Dosyalarla Çalışın",
    catFilesDesc: "Belgeleri biçimlendirin, dönüştürün ve yönetin.",

    // Tools
    toolIelts: "IELTS Deneme Testi",
    toolIeltsDesc: "Tüm bölümler için yapay zeka puanlaması ile tam IELTS simülasyonu.",
    toolCefr: "CEFR Seviye Testi",
    toolCefrDesc: "Doğru A1-C2 İngilizce yeterlilik değerlendirmesi.",
    toolSat: "SAT Dijital Pratiği",
    toolSatDesc: "Matematik ve Okuma/Yazma için deneme sınavları.",
    toolAiStudy: "AI Eğitim Asistanı",
    toolAiStudyDesc: "PDF'den özetler, bilgi kartları ve sınavlar oluşturun.",
    toolResumeBuilder: "Özgeçmiş Oluşturucu",
    toolResumeBuilderDesc: "Dakikalar içinde ATS dostu özgeçmişler oluşturun.",
    toolCvAnalyzer: "CV Analizörü",
    toolCvAnalyzerDesc: "CV'niz için yapay zeka puanlaması ve iyileştirme önerileri.",
    toolCoverLetter: "Kapak Mektubu AI",
    toolCoverLetterDesc: "İş tanımlarına göre uyarlanmış kapak mektupları oluşturun.",
    toolInterviewPrep: "Mülakat Hazırlığı AI",
    toolInterviewPrepDesc: "İK ve teknik sorularla deneme mülakatı.",
    toolAiWriterPro: "AI Yazar Pro",
    toolAiWriterProDesc: "E-postaları, raporları ve makaleleri anında tasarlayın.",
    toolQrGen: "QR Oluşturucu",
    toolQrGenDesc: "URL'lerden veya metinden anında QR kodları oluşturun.",
    toolPasswordGen: "Şifre Oluşturucu",
    toolPasswordGenDesc: "Güçlü ve güvenli şifreler oluşturun.",
    toolWordCounter: "Kelime Sayacı",
    toolWordCounterDesc: "Kelimeleri, karakterleri ve okuma süresini sayın.",
    toolMergePdf: "PDF Birleştirme",
    toolMergePdfDesc: "Birden fazla PDF dosyasını tek bir dosyada birleştirin.",
    toolCompressPdf: "PDF Sıkıştırma",
    toolCompressPdfDesc: "PDF belgelerinizin dosya boyutunu küçültün.",
    toolPdfToWord: "PDF'den Word'e",
    toolPdfToWordDesc: "Metni çıkarın ve PDF'yi düzenlenebilir biçimlere dönüştürün.",

    // Filters
    filterResume: "Özgeçmiş",
    filterPdf: "PDF",
    filterIelts: "IELTS",
    filterCoverLetter: "Kapak Mektubu",
    filterAiWriter: "İleri Yazar",
    filterTranslator: "Çevirmen",
    filterGrammar: "Dilbilgisi",
    // Admin Panel & Nav
    adminTitle: "Yönetici Paneli",
    adminSubtitle: "Tam site istatistikleri, günlükler ve finansal durum.",
    adminOnline: "Sistem Çevrimiçi",
    adminTotalUsers: "Toplam Kullanıcı",
    adminMrr: "Aylık Gelir (MRR)",
    adminAiTokens: "Toplam Yapay Zeka Jetonları",
    adminActiveSubs: "Aktif Abonelikler",
    adminRecentUsers: "Son Kullanıcılar",
    adminSecurityLogs: "Güvenlik Günlüğü",
    adminColUser: "Kullanıcı",
    adminColRole: "Rol",
    adminColDate: "Tarih",
    adminColEvent: "Olay",
    adminColIp: "IP Adresi",
    adminNavTelemetry: "Telemetri",
    adminNavPricing: "Fiyatlandırma Motoru",
    adminNavPromo: "Promosyon Kodları",
    adminNavUsers: "Kullanıcılar",
    adminExitDashboard: "Panele Dön",
    superAdminTitle: "Süper Yönetici",
    adminPanelTitle: "Yönetici Paneli",

    // Dashboard Recent Documents & Statuses
    recentDocsTitle: "Son Belgeler",
    viewAll: "Tümünü Gör",
    noDocsTitle: "Henüz belgeniz yok",
    noDocsDesc: "Yapay zeka ile dakikalar içinde ilk profesyonel belgenizi oluşturun.",
    createNewDoc: "Yeni Belge Oluştur",
    statusCompleted: "Tamamlandı",
    statusInProgress: "Devam Ediyor",
    statusDraft: "Taslak",

    // Documents Page
    documentsTitle: "Belgeler",
    documentsDesc: "Özgeçmişlerinizi, başvurularınızı ve belgelerinizi yönetin.",

    // Plans
    planFree: "Ücretsiz",
    planPro: "Pro",
    planPremium: "Premium",

    // AI Tools
    aiToolsTitle: "Yapay Zeka Araçları Merkezi",
    aiToolsDesc: "Kariyer belgelerinizi güçlü yapay zeka yardımcılarıyla geliştirin.",
    toolImproveWriting: "Yazımı İyileştir",
    toolImproveWritingDesc: "Metni yapıştırın ve yapay zeka profesyonel bir tona getirsin.",
    toolGenSummary: "Özet Oluştur",
    toolGenSummaryDesc: "Güçlü bir profesyonel özet oluşturun.",
    toolGenExp: "Deneyim Maddeleri",
    toolGenExpDesc: "Basit notları güçlü özgeçmiş maddelerine dönüştürün.",
    toolGenCover: "Kapak Mektubu Oluştur",
    toolGenCoverDesc: "Kişiselleştirilmiş bir kapak mektubu oluşturun.",
    toolAtsAnalyzer: "ATS Analizörü",
    toolAtsAnalyzerDesc: "Özgeçmişinizi ATS gereksinimlerine göre analiz edin.",
    toolTranslate: "Çeviri",
    toolTranslateDesc: "Belgeleri profesyonel tonu koruyarak çevirin.",

    // Main Hubs (Landing Page)
    hubCvBuilderTitle: "AI Özgeçmiş (CV) Oluşturucu",
    hubCvBuilderDesc:
      "20+ modern şablon, kullanımı kolay editör ve tek tıkla PDF veya Word formatında indirme.",
    hubCvBuilderBadge: "Özgeçmiş Şablonları",
    hubCvBuilderStat: "20+",
    hubCvBuilderStatLabel: "Tasarım",
    hubCopilotTitle: "AI Kariyer ve Mülakat Danışmanı",
    hubCopilotDesc:
      "7/24 akıllı asistan: özgeçmiş geliştirme, iş arama, mülakat hazırlığı ve kişiselleştirilmiş rehberlik.",
    hubCopilotBadge: "AI Asistan",
    hubCopilotStat: "7/24",
    hubCopilotStatLabel: "Canlı Destek",
    hubMockTestTitle: "AI Dil ve Mülakat Merkezi (Mock Test)",
    hubMockTestDesc:
      "İngilizce, Rusça ve Türkçe dil eğitimi, IELTS/CEFR seviye tespiti ve yapay zeka ile mülakat simülasyonu.",
    hubMockTestBadge: "Dil & Mülakat",
    hubMockTestStat: "AI",
    hubMockTestStatLabel: "Test ve Analiz",
  },
} as const;

type Translations = { [K in keyof typeof translations.en]: string };

export type { UzScript };

/** Cookie the server layout reads so the first paint already uses the chosen alphabet. */
export const UZ_SCRIPT_COOKIE = "NEXT_UZ_SCRIPT";
const UZ_SCRIPT_STORAGE = "DocNova-uz-script";

let newUzTranslations: Translations | null = null;
function getNewUzTranslations(): Translations {
  if (!newUzTranslations) {
    newUzTranslations = toNewUzbekDeep({ ...translations.uz }) as Translations;
  }
  return newUzTranslations;
}

interface LanguageContextType {
  lang: Lang;
  /** Uzbek Latin spelling: "old" (1995) or "new" (2026 alphabet: ö, ğ, ş, ç). */
  uzScript: UzScript;
  /** True when the interface shows Uzbek in the new 2026 alphabet. */
  isNewUz: boolean;
  setLang: (lang: Lang, uzScript?: UzScript) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "uz",
  uzScript: "old",
  isNewUz: false,
  setLang: () => {},
  t: translations.uz,
});

function isLang(value: unknown): value is Lang {
  return value === "uz" || value === "ru" || value === "en" || value === "tr";
}

export function LanguageProvider({
  children,
  initialLang = "uz",
  initialUzScript = "old",
}: {
  children: React.ReactNode;
  initialLang?: Lang;
  initialUzScript?: UzScript;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [uzScript, setUzScriptState] = useState<UzScript>(initialUzScript);

  // Sync state with localStorage on client mount if available
  useEffect(() => {
    try {
      const saved = localStorage.getItem("DocNova-lang");
      const savedScript = localStorage.getItem(UZ_SCRIPT_STORAGE);
      if (savedScript === "old" || savedScript === "new") {
        if (savedScript !== uzScript) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setUzScriptState(savedScript);
        }
        document.cookie = `${UZ_SCRIPT_COOKIE}=${savedScript}; path=/; max-age=31536000; SameSite=Lax`;
      }
      if (isLang(saved)) {
        if (saved !== lang) {
          setLangState(saved);
        }
        document.cookie = `NEXT_LOCALE=${saved}; path=/; max-age=31536000; SameSite=Lax`;
        if (typeof document !== "undefined") {
          document.documentElement.lang = saved;
        }
      } else {
        if (typeof document !== "undefined") {
          document.documentElement.lang = lang;
        }
      }
    } catch (e) {
      console.error(e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLang = React.useCallback((l: Lang, script: UzScript = "old") => {
    setLangState(l);
    setUzScriptState(script);
    try {
      if (typeof document !== "undefined") {
        document.documentElement.lang = l;
      }
      localStorage.setItem("DocNova-lang", l);
      localStorage.setItem(UZ_SCRIPT_STORAGE, script);
      document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=31536000; SameSite=Lax`;
      document.cookie = `${UZ_SCRIPT_COOKIE}=${script}; path=/; max-age=31536000; SameSite=Lax`;
    } catch (e) {
      console.error(e);
    }
    // Instant reload so all server and client components immediately switch language!
    if (typeof window !== "undefined" && typeof window.location?.reload === "function") {
      try {
        window.location.reload();
      } catch {
        // Safe fallback in test environments
      }
    }
  }, []);

  const isNewUz = lang === "uz" && uzScript === "new";

  const contextValue = React.useMemo(
    () => ({
      lang,
      uzScript,
      isNewUz,
      setLang,
      t: isNewUz
        ? getNewUzTranslations()
        : ((translations[lang] || translations.uz) as Translations),
    }),
    [lang, uzScript, isNewUz, setLang]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {isNewUz && <UzScriptDomConverter />}
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
