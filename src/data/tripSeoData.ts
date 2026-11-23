import { Language } from '../context/I18nContext'

export interface TripFaqItem {
  q: string
  a: string
}

export interface TripItineraryStep {
  step: number
  title: string
  time: string
  desc: string
}

export interface LocalizedSeoContent {
  metaTitle: string
  metaDesc: string
  h1Title: string
  tagline: string
  searchKeyword: string
  itinerary: TripItineraryStep[]
  faqs: TripFaqItem[]
}

export const TRIP_SEO_DATA: Record<string, Record<Language, LocalizedSeoContent>> = {
  // 1. Luxor ↔ Aswan
  'luxor-aswan': {
    en: {
      searchKeyword: 'Private transfer Luxor to Aswan',
      metaTitle: 'Private Transfer Luxor to Aswan | Private Car & HiAce Van ($53)',
      metaDesc: 'Book private transfer from Luxor to Aswan from $53 USD. Door-to-door hotel & cruise pickup, modern AC sedan or HiAce van, optional temple stops at Edfu & Kom Ombo.',
      h1Title: 'Private Transfer Luxor to Aswan',
      tagline: 'Direct door-to-door Nile Valley highway transit with optional temple stops at Edfu & Kom Ombo.',
      itinerary: [
        { step: 1, title: 'Hotel / Cruise Pickup in Luxor', time: '0 min', desc: 'Chauffeur meets you at your Luxor hotel lobby or Nile cruise reception with a personalized welcome signboard.' },
        { step: 2, title: 'Scenic Nile Valley Highway Transit', time: '1.5 hrs', desc: 'Relax in ice-cold air conditioning with chilled bottled water along the scenic desert and agricultural highway.' },
        { step: 3, title: 'Optional Temple Stops (Edfu & Kom Ombo)', time: 'Flexible', desc: 'Stop to explore the magnificent Temple of Horus at Edfu and the dual Temple of Sobek at Kom Ombo while your driver waits.' },
        { step: 4, title: 'Arrival & Drop-off in Aswan', time: '3.5 - 4 hrs', desc: 'Direct drop-off at your Aswan hotel, Nile cruise dock, or Aswan Airport. Pay your driver in cash.' },
      ],
      faqs: [
        { q: 'How long does the private transfer take from Luxor to Aswan?', a: 'A direct non-stop transfer takes approximately 3.5 to 4 hours (235 km). If you opt to add sightseeing stops at Edfu and Kom Ombo temples, total journey duration is roughly 6 to 7 hours.' },
        { q: 'Can we stop for sightseeing at Edfu and Kom Ombo temples along the way?', a: 'Yes! You can choose the Temple Route sightseeing transfer. Your chauffeur will safely guard your luggage inside the vehicle while you tour the temples.' },
        { q: 'What is the price and how do I pay?', a: 'The fixed cash price starts at $53 USD for a private Sedan (1-3 passengers), and $65 USD for a VIP Luxury Car or Toyota HiAce Van. You pay your driver in cash (USD, EUR, or EGP) upon drop-off with zero advance deposit.' },
        { q: 'Are child car seats and large suitcases accommodated?', a: 'Yes. Our sedans hold 2-3 large bags, and our spacious Toyota HiAce vans accommodate up to 8-10 passengers with 10+ suitcases. Child seats can be requested in advance.' },
      ],
    },
    de: {
      searchKeyword: 'Privater Transfer Luxor nach Assuan',
      metaTitle: 'Privater Transfer Luxor nach Assuan | Auto & Van ($53)',
      metaDesc: 'Privater Transfer von Luxor nach Assuan ab $53 USD. Tür-zu-Tür-Abholung von Hotel & Nilkreuzfahrt, moderne klimatisierte Limousine oder Van, optionale Tempelstopps in Edfu & Kom Ombo.',
      h1Title: 'Privater Transfer Luxor nach Assuan',
      tagline: 'Direkte und komfortable Fahrt durch das Niltal mit optionalen Besichtigungsstopps in Edfu und Kom Ombo.',
      itinerary: [
        { step: 1, title: 'Abholung in Luxor (Hotel oder Schiff)', time: '0 Min.', desc: 'Ihr Chauffeur erwartet Sie in der Hotellobby oder am Schiffsanleger mit einem Namensschild.' },
        { step: 2, title: 'Fahrt entlang der Niltal-Autobahn', time: '1,5 Std.', desc: 'Genießen Sie die klimatisierte Fahrt mit gekühltem Flaschenwasser durch die malerische Landschaft.' },
        { step: 3, title: 'Optionale Tempelbesuche (Edfu & Kom Ombo)', time: 'Flexibel', desc: 'Besichtigen Sie den Horus-Tempel in Edfu und den Krokodil-Tempel in Kom Ombo in Ihrem eigenen Tempo.' },
        { step: 4, title: 'Ankunft in Assuan', time: '3,5 - 4 Std.', desc: 'Bequeme Ankunft direkt an Ihrem Hotel, Nilkreuzfahrtschiff oder Flughafen in Assuan. Barzahlung vor Ort.' },
      ],
      faqs: [
        { q: 'Wie lange dauert die Fahrt von Luxor nach Assuan?', a: 'Die direkte Fahrt dauert etwa 3,5 bis 4 Stunden (235 km). Mit Tempelstopps in Edfu und Kom Ombo ca. 6 bis 7 Stunden.' },
        { q: 'Wie bezahle ich die Fahrt?', a: 'Sie zahlen den festen Preis ($53 USD für Limousine, $65 für VIP oder Van) bequem in bar bei der Ankunft in USD, EUR oder EGP. Keine Kreditkarte oder Vorauszahlung erforderlich.' },
      ],
    },
    fr: {
      searchKeyword: 'Transfert privé Louxor vers Assouan',
      metaTitle: 'Transfert Privé Louxor vers Assouan | Voiture & Minivan ($53)',
      metaDesc: 'Réservez votre transfert privé de Louxor à Assouan dès 53 $ USD. Prise en charge porte-à-porte, berline moderne avec climatisation ou van HiAce, arrêts facultatifs aux temples d’Edfou et Kom Ombo.',
      h1Title: 'Transfert Privé Louxor vers Assouan',
      tagline: 'Trajet direct et confortable le long de la vallée du Nil avec arrêts facultatifs à Edfou et Kom Ombo.',
      itinerary: [
        { step: 1, title: 'Prise en charge à Louxor', time: '0 min', desc: 'Votre chauffeur privé vous accueille à l’hôtel ou au bateau avec une pancarte à votre nom.' },
        { step: 2, title: 'Trajet sur l’autoroute du Nil', time: '1h30', desc: 'Véhicule climatisé avec bouteilles d’eau fraîche et sièges confortables.' },
        { step: 3, title: 'Arrêts visites facultatifs (Edfou & Kom Ombo)', time: 'À votre rythme', desc: 'Visitez le temple d’Horus à Edfou et le temple de Sobek à Kom Ombo en toute tranquillité.' },
        { step: 4, title: 'Arrivée à Assouan', time: '3h30 - 4h', desc: 'Dépôt direct à votre hôtel ou bateau de croisière. Paiement en espèces sur place.' },
      ],
      faqs: [
        { q: 'Combien de temps dure le transfert Louxor - Assouan ?', a: 'Le trajet direct dure 3h30 à 4h. Avec la visite des temples d’Edfou et Kom Ombo, comptez environ 6 à 7 heures.' },
        { q: 'Quels sont les tarifs et modes de paiement ?', a: 'Tarif fixe à partir de 53 $ USD en berline et 65 $ USD en Van HiAce. Paiement en espèces au chauffeur à l’arrivée.' },
      ],
    },
    zh: {
      searchKeyword: '卢克索到阿斯旺专属包车服务',
      metaTitle: '卢克索到阿斯旺专属包车服务 | 轿车与海狮商务车 ($53)',
      metaDesc: '预订卢克索至阿斯旺专属包车仅需 $53 美元起。酒店与游轮上门接送，强劲冷气舒适轿车或丰田海狮商务车，可选埃德夫和康翁波神庙游览经停。',
      h1Title: '卢克索 ↔ 阿斯旺 专属城际包车',
      tagline: '沿尼罗河谷公路门到门直达，可选埃德夫神庙与康翁波神庙游览经停。',
      itinerary: [
        { step: 1, title: '卢克索酒店/游轮专属举牌接驾', time: '0 分钟', desc: '专业司导在大堂或码头举姓名牌迎接，协助搬运行李。' },
        { step: 2, title: '尼罗河谷公路舒适行驶', time: '1.5 小时', desc: '车内配备强劲冰爽冷气与免费冷藏瓶装水，中途可随时停靠休息。' },
        { step: 3, title: '可选埃德夫神庙与康翁波神庙经停', time: '自由安排', desc: '司导在车旁看管行李，您可以安心参观荷鲁斯神庙与双神庙。' },
        { step: 4, title: '安全抵达阿斯旺目的地', time: '3.5 - 4 小时', desc: '直达阿斯旺酒店、游轮码头或机场。下车直接向司机支付美元现金，无需任何预付款。' },
      ],
      faqs: [
        { q: '卢克索到阿斯旺包车需要多长时间？', a: '直达车程约 3.5 至 4 小时（235公里）。如增加埃德夫和康翁波神庙经停游览，全程约 6 至 7 小时。' },
        { q: '车费如何支付？有定金要求吗？', a: '一口价固定美元：普通轿车仅需 $53 美元，丰田海狮商务车 $65 美元。零定金要求，到达目的地后直接向司机支付现金（支持美元、欧元或埃镑）。' },
      ],
    },
    it: {
      searchKeyword: 'Transfer privato Luxor Assuan',
      metaTitle: 'Transfer Privato Luxor ad Assuan | Auto & Minivan ($53)',
      metaDesc: 'Transfer privato da Luxor ad Assuan da $53 USD. Servizio porta a porta da hotel e crociere sul Nilo, auto moderna con aria condizionata o van HiAce, soste opzionali a Edfu e Kom Ombo.',
      h1Title: 'Transfer Privato Luxor ↔ Assuan',
      tagline: 'Viaggio privato e rilassante lungo la valle del Nilo con soste opzionali ai templi di Edfu e Kom Ombo.',
      itinerary: [
        { step: 1, title: 'Incontro in hotel o crociera a Luxor', time: '0 min', desc: 'L’autista vi accoglie con cartello nominativo personalizzato.' },
        { step: 2, title: 'Viaggio panoramico lungo il Nilo', time: '1,5 ore', desc: 'Aria condizionata potente e bottigliette d’acqua fresca a bordo.' },
        { step: 3, title: 'Soste opzionali ai templi (Edfu e Kom Ombo)', time: 'Flessibile', desc: 'Visita i templi in libertà mentre i bagagli restano custoditi al sicuro in auto.' },
        { step: 4, title: 'Arrivo ad Assuan', time: '3,5 - 4 ore', desc: 'Arrivo direttamente al vostro hotel o nave. Pagamento in contanti all’arrivo.' },
      ],
      faqs: [
        { q: 'Quanto dura il transfer da Luxor ad Assuan?', a: 'Il tragitto diretto dura circa 3,5 - 4 ore. Con le soste ai templi di Edfu e Kom Ombo la durata complessiva è di circa 6 - 7 ore.' },
        { q: 'Quanto costa e come si effettua il pagamento?', a: 'Prezzo fisso da $53 USD per berlina e $65 USD per minivan HiAce. Si paga in contanti al drop-off senza anticipi.' },
      ],
    },
    es: {
      searchKeyword: 'Traslado privado Lúxor a Asuán',
      metaTitle: 'Traslado Privado de Lúxor a Asuán | Coche & Minivan ($53)',
      metaDesc: 'Reserva tu traslado privado de Lúxor a Asuán desde $53 USD. Recogida puerta a puerta en hotel o crucero, coche con aire acondicionado o van HiAce, paradas opcionales en templos de Edfu y Kom Ombo.',
      h1Title: 'Traslado Privado Lúxor a Asuán',
      tagline: 'Viaje cómodo y seguro a lo largo del Nilo con opción de paradas turísticas en los templos de Edfu y Kom Ombo.',
      itinerary: [
        { step: 1, title: 'Recogida en Lúxor (Hotel o Crucero)', time: '0 min', desc: 'Tu chófer te espera en recepción con un cartel personalizado con tu nombre.' },
        { step: 2, title: 'Trayecto por carretera del Valle del Nilo', time: '1.5 hrs', desc: 'Aire acondicionado potente y agua embotellada fría durante el viaje.' },
        { step: 3, title: 'Paradas opcionales en templos (Edfu y Kom Ombo)', time: 'A tu ritmo', desc: 'Visita los templos con total tranquilidad mientras tu equipaje queda vigilado en el vehículo.' },
        { step: 4, title: 'Llegada a Asuán', time: '3.5 - 4 hrs', desc: 'Llegada directa a tu hotel o barco en Asuán. Pago en efectivo al chófer.' },
      ],
      faqs: [
        { q: '¿Cuánto tiempo dura el traslado directo?', a: 'El traslado directo dura entre 3.5 y 4 horas (235 km). Si añades paradas en Edfu y Kom Ombo, unas 6 a 7 horas.' },
        { q: '¿Cómo se paga el servicio?', a: 'Tarifa fija en USD ($53 en sedán, $65 en van HiAce). Se paga en efectivo al finalizar el viaje sin necesidad de tarjeta ni depósito.' },
      ],
    },
    ar: {
      searchKeyword: 'توصيل خاص من الأقصر إلى أسوان',
      metaTitle: 'توصيل خاص من الأقصر إلى أسوان | سيارة خاصة وفان هايس ($53)',
      metaDesc: 'احجز توصيل خاص بين الأقصر وأسوان بأسعار تبدأ من 53$ دولار. سيارات سيدان حديثة وفان تويوتا هايس مكيفة مع استقبال شخصي وإمكانية التوقف في معبدي إدفو وكوم أمبو.',
      h1Title: 'توصيل سياحي خاص بين الأقصر وأسوان',
      tagline: 'انتقال مباشر وسريع عبر طريق وادي النيل مع إمكانية التوقف لزيارة معبدي إدفو وكوم أمبو.',
      itinerary: [
        { step: 1, title: 'الاستقبال في الأقصر من الفندق أو الكروز', time: '0 دقيقة', desc: 'سائقك المحترف في انتظارك حاملاً لافتة ترحيب باسمك مع المساعدة في الحقائب.' },
        { step: 2, title: 'رحلة مريحة ومكيفة', time: 'ساعة ونصف', desc: 'تكييف مثلج ومياه معدنية باردة وسيارة حديثة ومجهزة بالكامل.' },
        { step: 3, title: 'توقف اختياري لزيارة معبدي إدفو وكوم أمبو', time: 'وقت مرن', desc: 'زيارة المعابد الفرعونية بحرية تامة مع تأمين حقائبك بالكامل داخل السيارة.' },
        { step: 4, title: 'الوصول إلى أسوان', time: '3.5 - 4 ساعات', desc: 'توصيل مباشر إلى فندقك أو كروز أسوان أو المطار. الدفع نقداً بالدولار عند الوصول.' },
      ],
      faqs: [
        { q: 'كم تستغرق المسافة بين الأقصر وأسوان بالسيارة الخاصة؟', a: 'تستغرق الرحلة المباشرة حوالي 3.5 إلى 4 ساعات (235 كم). وإذا تم التوقف في معبدي إدفو وكوم أمبو تستغرق الرحلة حوالي 6 إلى 7 ساعات.' },
        { q: 'كيف يتم دفع قيمة الرحلة؟', a: 'السعر محدد وثابت بالدولار الأمريكي (53$ للسيدان، و65$ لفان تويوتا هايس). يتم الدفع نقداً للسائق عند الوصول بدون أي مقدم أو فيزا.' },
      ],
    },
  },

  // 2. Hurghada to Luxor Private Car Day Trip
  'hurghada-luxor-day-trip': {
    en: {
      searchKeyword: 'Hurghada to Luxor private car day trip',
      metaTitle: 'Hurghada to Luxor Private Car Day Trip | All-Inclusive Tour ($140)',
      metaDesc: 'The premier private day trip from Hurghada to Luxor by private car. Visit Karnak Temple, Valley of the Kings, Medinet Habu, and Luxor Temple with dedicated chauffeur for $140 USD.',
      h1Title: 'Hurghada to Luxor Private Car Day Trip',
      tagline: 'Full-day private chauffeured excursion from the Red Sea to Egypt’s ancient capital and back in total comfort.',
      itinerary: [
        { step: 1, title: 'Early Morning Hotel Pickup in Hurghada', time: '05:00 AM', desc: 'Private air-conditioned car arrives directly at your Hurghada, Sahl Hasheesh, or El Gouna hotel reception.' },
        { step: 2, title: 'Desert Expressway Transit to the Nile', time: '09:00 AM', desc: 'Cross the dramatic Red Sea desert mountains with comfortable rest stops for coffee and breakfast.' },
        { step: 3, title: 'East Bank: Grand Karnak & Luxor Temples', time: '10:00 AM', desc: 'Explore the monumental Hypostyle Hall at Karnak Temple and Luxor Temple along the Nile corniche.' },
        { step: 4, title: 'West Bank: Valley of the Kings & Medinet Habu', time: '01:30 PM', desc: 'Marvel at the royal tombs in the Valley of the Kings, the Temple of Ramesses III (Medinet Habu), and the Colossi of Memnon.' },
        { step: 5, title: 'Relaxing Evening Return to Hurghada Resort', time: '07:30 PM', desc: 'Comfortable air-conditioned ride back to your Hurghada resort in time for dinner.' },
      ],
      faqs: [
        { q: 'What is included in the $140 USD private car day trip?', a: 'Includes a dedicated modern air-conditioned Sedan car, licensed professional driver for the entire day (14-16 hours), fuel, highway tolls, checkpoint clearances, and chilled bottled water. The car and driver stay with you at every temple.' },
        { q: 'How long is the drive from Hurghada to Luxor?', a: 'The drive is approximately 4 to 4.5 hours each way across a modern, paved desert highway with safe police checkpoints.' },
        { q: 'Do you force visits to alabaster factories or souvenir shops?', a: 'Never. Submarina Trips enforces a strict Zero-Commission guarantee. Your time is 100% yours to explore the monuments without unwanted commercial detours.' },
        { q: 'Can we customize the temples we visit in Luxor?', a: 'Yes! Because this is a 100% private journey, you set the itinerary and pace. Want to see Hatshepsut Temple, Luxor Museum, or take a felucca ride? Just let your driver know.' },
      ],
    },
    de: {
      searchKeyword: 'Hurghada nach Luxor privater Tagesausflug',
      metaTitle: 'Tagesausflug von Hurghada nach Luxor im Privatwagen ($140)',
      metaDesc: 'Bester privater Tagesausflug von Hurghada nach Luxor mit privater Limousine. Besuchen Sie Karnak, Tal der Könige, Medinet Habu und Memnonkolosse für $140 USD.',
      h1Title: 'Tagesausflug von Hurghada nach Luxor',
      tagline: 'Ganztägiger privater Chauffeurservice vom Roten Meer zu den berühmtesten Monumenten der Pharaonen.',
      itinerary: [
        { step: 1, title: 'Frühmorgendliche Abholung am Hotel', time: '05:00 Uhr', desc: 'Bequeme Abholung direkt an der Rezeption Ihres Resorts in Hurghada oder El Gouna.' },
        { step: 2, title: 'Fahrt über die Wüstenautobahn', time: '09:00 Uhr', desc: 'Überquerung der Wüste mit sicheren Raststopps für Frühstück und Kaffee.' },
        { step: 3, title: 'Ostbank: Karnak & Luxor Tempel', time: '10:00 Uhr', desc: 'Besichtigung des monumentalen Karnak-Tempels und des Luxor-Tempels am Nil.' },
        { step: 4, title: 'Westbank: Tal der Könige & Medinet Habu', time: '13:30 Uhr', desc: 'Erkundung der Königsgräber und des Totentempels von Ramses III.' },
        { step: 5, title: 'Rückkehr zum Resort in Hurghada', time: '19:30 Uhr', desc: 'Entspannte Rückfahrt zu Ihrem Hotel in Hurghada rechtzeitig zum Abendessen.' },
      ],
      faqs: [
        { q: 'Was ist im Preis von $140 USD enthalten?', a: 'Das gesamte private Fahrzeug (klimatisierte Limousine), der Chauffeur für den gesamten Tag (14-16 Std.), Benzin, Maut und freie Fahrt an Kontrollpunkten.' },
        { q: 'Gibt es Verkaufsstopps in Basaren?', a: 'Absolut keine. Wir garantieren 100% private Besichtigungen ohne erzwungene Souvenirgeschäfte.' },
      ],
    },
    fr: {
      searchKeyword: 'Excursion privée Hurghada Louxor en voiture',
      metaTitle: 'Excursion Hurghada à Louxor en Voiture Privée ($140)',
      metaDesc: 'Excursion privée d’une journée de Hurghada à Louxor en voiture avec chauffeur. Visitez Karnak, Vallée des Rois et Medinet Habou pour 140 $ USD.',
      h1Title: 'Excursion Hurghada à Louxor en Voiture Privée',
      tagline: 'Circuit d’une journée complète depuis la mer Rouge vers les merveilles de Louxor dans un véhicule privé et climatisé.',
      itinerary: [
        { step: 1, title: 'Départ matinal de votre hôtel', time: '05h00', desc: 'Prise en charge directe au hall de votre hôtel à Hurghada ou El Gouna.' },
        { step: 2, title: 'Trajet à travers le désert', time: '09h00', desc: 'Route moderne avec pauses café et petit-déjeuner.' },
        { step: 3, title: 'Rive Est : Temples de Karnak & Louxor', time: '10h00', desc: 'Visite des fabuleux temples pharaoniques.' },
        { step: 4, title: 'Rive Ouest : Vallée des Rois & Médinet Habou', time: '13h30', desc: 'Découvrez les tombes royales et les colosses de Memnon.' },
        { step: 5, title: 'Retour à votre resort à Hurghada', time: '19h30', desc: 'Trajet retour serein et climatisé pour le dîner à votre hôtel.' },
      ],
      faqs: [
        { q: 'Combien coûte cette excursion privée à la journée ?', a: 'Prix fixe de 140 $ USD pour le véhicule complet avec chauffeur toute la journée. Paiement en espèces sur place.' },
      ],
    },
    zh: {
      searchKeyword: '赫尔格达往返卢克索专属一日游包车',
      metaTitle: '赫尔格达往返卢克索专属一日游包车 | 私享专车 ($140)',
      metaDesc: '赫尔格达至卢克索尊享包车一日游仅需 $140 美元。包含往返全天专车与持证司导，游览卡纳克神庙、帝王谷、哈布城与门农巨像，绝无购物陷阱。',
      h1Title: '赫尔格达 ↔ 卢克索 私享包车一日游',
      tagline: '红海度假区往返古都卢克索全天专车，尊享全景古迹观光，舒适无忧。',
      itinerary: [
        { step: 1, title: '赫尔格达酒店清晨接驾', time: '清晨 05:00', desc: '专车直达赫尔格达或爱尔高纳酒店大堂接您出发。' },
        { step: 2, title: '沙漠高速公路舒适穿越', time: '上午 09:00', desc: '穿越红海群山与东部沙漠，途中安排舒适茶歇与早餐休息。' },
        { step: 3, title: '东岸探秘：卡纳克神庙与卢克索神庙', time: '上午 10:00', desc: '打卡壮丽的巨石柱林与法老神庙。' },
        { step: 4, title: '西岸巡礼：帝王谷与哈布城', time: '下午 13:30', desc: '探索古埃及法老王陵、拉美西斯三世神庙与门农巨像。' },
        { step: 5, title: '安全返回红海度假村', time: '晚上 19:30', desc: '专车安全平稳送回赫尔格达酒店，准时享用丰盛晚餐。' },
      ],
      faqs: [
        { q: '140 美元包车费用包含哪些项目？', a: '包含全天独立空调轿车、专属持证司导服务（全天14-16小时）、燃油费、高速过路费、警方检查站特别通行许可及冷藏饮用水。车和司机全天在各景区门口候命。' },
        { q: '会有强制进店购物吗？', a: '绝对没有！Submarina Trips 严格执行“零回扣、零进店”商业准则，时间完全属于您，无任何雪花石膏店或香精店套路。' },
      ],
    },
    it: {
      searchKeyword: 'Escursione privata da Hurghada a Luxor in auto',
      metaTitle: 'Escursione Hurghada a Luxor in Auto Privata ($140)',
      metaDesc: 'La migliore escursione privata di un giorno da Hurghada a Luxor. Visita Karnak, Valle dei Re e Medinet Habu con berlina privata e autista per $140 USD.',
      h1Title: 'Escursione da Hurghada a Luxor in Auto Privata',
      tagline: 'Tour privato di una giornata dal Mar Rosso all’antica capitale dei Faraoni.',
      itinerary: [
        { step: 1, title: 'Partenza dall’hotel a Hurghada', time: '05:00', desc: 'Prelievo diretto presso il vostro resort sul Mar Rosso.' },
        { step: 2, title: 'Attraversamento panoramico del deserto', time: '09:00', desc: 'Soste ristoro per colazione e caffè lungo l’autostrada.' },
        { step: 3, title: 'Riva Est: Templi di Karnak e Luxor', time: '10:00', desc: 'Visita ai più grandi templi del mondo antico.' },
        { step: 4, title: 'Riva Ovest: Valle dei Re e Medinet Habu', time: '13:30', desc: 'Scoperta delle tombe reali e dei Colossi di Memnone.' },
        { step: 5, title: 'Ritorno al resort di Hurghada', time: '19:30', desc: 'Rientro in auto climatizzata in tempo per la cena.' },
      ],
      faqs: [
        { q: 'Cosa include la tariffa di $140 USD?', a: 'Auto privata climatizzata per l’intera giornata (14-16 ore), autista con licenza, carburante, pedaggi e acqua fresca a bordo.' },
      ],
    },
    es: {
      searchKeyword: 'Excursión privada Hurghada a Lúxor en coche',
      metaTitle: 'Excursión de Hurghada a Lúxor en Coche Privado ($140)',
      metaDesc: 'La mejor excursión de un día desde Hurghada a Lúxor en coche privado. Visita Karnak, Valle de los Reyes y Medinet Habu por $140 USD con chófer dedicado.',
      h1Title: 'Excursión Privada Hurghada a Lúxor en Coche',
      tagline: 'Excursión de día completo desde los resorts del Mar Rojo hasta los templos de Lúxor en coche privado.',
      itinerary: [
        { step: 1, title: 'Recogida temprano en tu hotel', time: '05:00 AM', desc: 'El coche privado te recoge en la recepción de tu resort en Hurghada.' },
        { step: 2, title: 'Viaje por la autopista del desierto', time: '09:00 AM', desc: 'Paradas cómodas para desayunar y tomar café.' },
        { step: 3, title: 'Orilla Este: Templos de Karnak y Lúxor', time: '10:00 AM', desc: 'Recorre las colosales salas hipóstilas de Karnak.' },
        { step: 4, title: 'Orilla Oeste: Valle de los Reyes y Medinet Habu', time: '01:30 PM', desc: 'Descubre las tumbas de los faraones y los Colosos de Memnón.' },
        { step: 5, title: 'Regreso al resort en Hurghada', time: '07:30 PM', desc: 'Viaje de vuelta relajado y con aire acondicionado a tiempo para cenar.' },
      ],
      faqs: [
        { q: '¿Qué incluye la excursión de $140 USD?', a: 'Vehículo privado completo (sedán moderno), chófer dedicado todo el día (14-16 hrs), combustible, peajes y botellas de agua fría.' },
      ],
    },
    ar: {
      searchKeyword: 'رحلة يوم كامل من الغردقة إلى الأقصر بالسيارة الخاصة',
      metaTitle: 'رحلة يوم كامل من الغردقة إلى الأقصر بسيارة خاصة ($140)',
      metaDesc: 'أفضل رحلة يوم كامل من الغردقة إلى الأقصر بسيارة خاصة مع سائق محترف. زيارة معابد الكرنك ووادي الملوك ومدينة هابو بسعر ثابت 140$ دولار شامل الانتقالات ذهاب وعودة.',
      h1Title: 'رحلة يوم كامل من الغردقة إلى الأقصر بسيارة خاصة',
      tagline: 'جولة سياحية خاصة وشاملة ليوم كامل من شواطئ البحر الأحمر إلى معابد الأقصر الخالدة.',
      itinerary: [
        { step: 1, title: 'الانطلاق صباحاً من فندق الغردقة', time: '05:00 صباحاً', desc: 'سيارة خاصة حديثة ومكيفة أمام بوابة فندقك في الغردقة أو الجونة.' },
        { step: 2, title: 'عبور طريق الصحراء الشرقية السريع', time: '09:00 صباحاً', desc: 'استراحات آمنة لتناول القهوة والإفطار وسط الجبال الخلابة.' },
        { step: 3, title: 'البر الشرقي: معبد الكرنك ومعبد الأقصر', time: '10:00 صباحاً', desc: 'استكشاف أعظم المعابد التاريخية بصحبة سائقك الذي ينتظرك أمام كل معبد.' },
        { step: 4, title: 'البر الغربي: وادي الملوك ومعبد مدينة هابو', time: '01:30 ظهراً', desc: 'جولة بين مقابر الفراعنة وتمثالي ممنون ومعبد رمسيس الثالث.' },
        { step: 5, title: 'العودة المريحة إلى منتجع الغردقة', time: '07:30 مساءً', desc: 'العودة بالسيارة المكيفة في موعد العشاء بفندقك.' },
      ],
      faqs: [
        { q: 'ماذا يشمل سعر الرحلة 140$ دولار؟', a: 'يشمل السيارة الخاصة بالكامل مع سائق سياحي معتمد طوال اليوم (14 إلى 16 ساعة)، والوقود والرسوم وتأمين الحقائب والمياه المعدنية الباردة.' },
        { q: 'هل توجد أي زيارات إجبارية لبازارات أو معارض ألباستر؟', a: 'أبداً! شركة Submarina Trips تطبق سياسة صارمة خالية من العمولات أو إجبار السياح على المحلات التجارية. وقتك بالكامل مخصص للآثار والمتعة.' },
      ],
    },
  },

  // 3. Luxor Airport Pickup
  'luxor-airport': {
    en: {
      searchKeyword: 'Luxor airport pickup',
      metaTitle: 'Luxor Airport Pickup (LXR) | Terminal VIP Chauffeur ($10)',
      metaDesc: 'Skip taxi haggling at Luxor International Airport (LXR). Your personal driver waits in the arrival hall with your name sign. Fixed $10 USD cash rate to any hotel or cruise.',
      h1Title: 'Luxor Airport Pickup & Private Transfer (LXR)',
      tagline: 'Guaranteed VIP terminal greeting, flight tracking, and direct hotel or Nile cruise link for just $10 USD.',
      itinerary: [
        { step: 1, title: 'Flight Tracking & Landing', time: 'Landing', desc: 'We monitor your incoming flight number to adjust for early arrivals or flight delays automatically.' },
        { step: 2, title: 'Terminal Arrival Hall Meet & Greet', time: '+15 min', desc: 'Chauffeur stands immediately outside the baggage claim holding a personalized welcome signboard.' },
        { step: 3, title: 'Luggage Assistance & Escort', time: '+20 min', desc: 'Your driver handles your suitcases and escorts you directly to the parked, pre-cooled air-conditioned car.' },
        { step: 4, title: 'Direct Hotel or Nile Cruise Drop-Off', time: '+35 min', desc: 'Relax during a short, smooth drive to your Luxor hotel reception or Nile cruise ship. Pay cash in USD.' },
      ],
      faqs: [
        { q: 'Where does the driver wait for me at Luxor Airport?', a: 'Your chauffeur waits inside the arrival hall terminal, right after customs and baggage claim exit, holding a signboard clearly displaying your name.' },
        { q: 'What happens if my flight is delayed?', a: 'Zero worries! We monitor live flight radar. Your chauffeur will automatically adjust pickup time with zero waiting fees or delay penalties.' },
        { q: 'How much is the airport transfer and how do I pay?', a: 'The fixed price is $10 USD for a private Sedan (1-3 guests) or $15 USD for a Toyota HiAce van (up to 10 guests). Pay your driver in cash upon arrival with zero advance deposit.' },
        { q: 'Do you drop off at Nile cruise ships docked along the river?', a: 'Yes! We deliver door-to-door to any hotel, guesthouse, or Nile cruise dock on the East or West Bank of Luxor.' },
      ],
    },
    de: {
      searchKeyword: 'Flughafentransfer Luxor',
      metaTitle: 'Flughafentransfer Luxor (LXR) | VIP Abholservice ($10)',
      metaDesc: 'Kein Feilschen am Flughafen Luxor (LXR). Ihr privater Chauffeur wartet mit Namensschild in der Ankunftshalle. Fester Barpreis von nur $10 USD.',
      h1Title: 'Flughafenabholung & Transfer Luxor (LXR)',
      tagline: 'Persönlicher Empfang am Terminal, Flugverfolgung und direkter Transfer zum Hotel oder Nilkreuzfahrtschiff.',
      itinerary: [
        { step: 1, title: 'Flugverfolgung', time: 'Landung', desc: 'Wir überwachen Ihre Flugnummer und passen uns eventuellen Verspätungen automatisch an.' },
        { step: 2, title: 'VIP-Empfang in der Ankunftshalle', time: '+15 Min.', desc: 'Ihr Chauffeur erwartet Sie mit einem persönlichen Namensschild direkt nach der Gepäckausgabe.' },
        { step: 3, title: 'Gepäckservice', time: '+20 Min.', desc: 'Begleitung zum vorgekühlten Fahrzeug und Einladen der Koffer.' },
        { step: 4, title: 'Direkte Ankunft am Hotel oder Schiff', time: '+35 Min.', desc: 'Kurze, entspannte Fahrt direkt zur Rezeption. Barzahlung in USD, EUR oder EGP.' },
      ],
      faqs: [
        { q: 'Wo wartet der Fahrer am Flughafen Luxor?', a: 'Direkt im Ankunftsterminal nach dem Ausgang mit einem gut sichtbaren Namensschild.' },
        { q: 'Was kostet der Transfer?', a: 'Nur $10 USD für eine private Limousine (1-3 Pers.) und $15 USD für einen Van. Keine versteckten Kosten.' },
      ],
    },
    fr: {
      searchKeyword: 'Transfert aéroport Louxor',
      metaTitle: 'Transfert Aéroport Louxor (LXR) | Accueil VIP Terminal ($10)',
      metaDesc: 'Évitez les tracas des taxis à l’aéroport de Louxor (LXR). Votre chauffeur vous attend avec une pancarte à votre nom dans le terminal. Tarif fixe de 10 $ USD.',
      h1Title: 'Transfert Aéroport de Louxor (LXR)',
      tagline: 'Accueil personnalisé avec pancarte, suivi de vol et dépose directe à votre hôtel ou bateau de croisière pour 10 $ USD.',
      itinerary: [
        { step: 1, title: 'Suivi de vol en direct', time: 'Atterrissage', desc: 'Aucun frais en cas de retard de vol.' },
        { step: 2, title: 'Accueil dans le terminal', time: '+15 min', desc: 'Chauffeur avec pancarte nominative à la sortie des bagages.' },
        { step: 3, title: 'Prise en charge des bagages', time: '+20 min', desc: 'Installation dans le véhicule climatisé.' },
        { step: 4, title: 'Arrivée à votre hôtel ou croisière', time: '+35 min', desc: 'Dépôt direct à votre hébergement.' },
      ],
      faqs: [
        { q: 'Où m’attend le chauffeur à l’aéroport ?', a: 'À la sortie de la zone de récupération des bagages avec une pancarte affichant votre nom.' },
      ],
    },
    zh: {
      searchKeyword: '卢克索机场接送机包车',
      metaTitle: '卢克索机场接机 (LXR) | 航站楼举牌尊享专车 ($10)',
      metaDesc: '告别卢克索机场 (LXR) 出租车漫天要价。专业司导在到达大厅举牌迎接，一口价 $10 美元直达卢克索市区酒店或尼罗河游轮码头。',
      h1Title: '卢克索国际机场 (LXR) 尊享接送机专车',
      tagline: '航班动态实时追踪、航站楼姓名牌接驾、直达酒店大堂仅需 $10 美元。',
      itinerary: [
        { step: 1, title: '航班动态智能监测', time: '落地', desc: '根据航班号实时追踪起降时间，无论延误或早到均无需补缴任何等待费。' },
        { step: 2, title: '航站楼内专属举牌接驾', time: '+15 分钟', desc: '司导手持醒目客人姓名标牌在行李提取区出口处守候。' },
        { step: 3, title: '协助行李搬运并引导上车', time: '+20 分钟', desc: '专车已提前开启强劲冷气，行李妥善安放。' },
        { step: 4, title: '直达酒店前台或游轮登船口', time: '+35 分钟', desc: '短途平稳行驶至目的地。下车支付 $10 美元现金即可。' },
      ],
      faqs: [
        { q: '司机会在卢克索机场哪里等我？', a: '司机会手持写有您名字的标牌，在到达大厅行李提取出口处迎接您，一目了然。' },
        { q: '接机价格是多少？支持哪些支付方式？', a: '一口价固定：普通舒适轿车 $10 美元（1-3人），海狮商务车 $15 美元（至多10人）。到达酒店后直接付现金给司机，无任何附加费用。' },
      ],
    },
    it: {
      searchKeyword: 'Transfer aeroporto Luxor',
      metaTitle: 'Transfer Aeroporto Luxor (LXR) | Accoglienza VIP Terminal ($10)',
      metaDesc: 'Evita le trattative coi taxi all’aeroporto di Luxor (LXR). Autista privato con cartello nominativo nella sala arrivi a soli $10 USD.',
      h1Title: 'Transfer Aeroporto di Luxor (LXR)',
      tagline: 'Accoglienza VIP al terminal, monitoraggio volo e transfer diretto in hotel o crociera sul Nilo a soli $10 USD.',
      itinerary: [
        { step: 1, title: 'Tracciamento del volo', time: 'Atterraggio', desc: 'Nessun problema in caso di ritardo del volo.' },
        { step: 2, title: 'Accoglienza con cartello', time: '+15 min', desc: 'Autista con cartello personalizzato nella hall arrivi.' },
        { step: 3, title: 'Assistenza bagagli', time: '+20 min', desc: 'Sistemazione nell’auto con aria condizionata.' },
        { step: 4, title: 'Arrivo a destinazione', time: '+35 min', desc: 'Arrivo diretto in hotel o crociera sul Nilo.' },
      ],
      faqs: [
        { q: 'Quanto costa il transfer dall’aeroporto di Luxor?', a: 'Prezzo fisso di $10 USD per berlina e $15 USD per minivan HiAce. Pagamento in contanti.' },
      ],
    },
    es: {
      searchKeyword: 'Traslado aeropuerto Lúxor',
      metaTitle: 'Traslado Aeropuerto de Lúxor (LXR) | Recogida VIP ($10)',
      metaDesc: 'Evita regateos en el aeropuerto de Lúxor (LXR). Tu chófer te espera en la terminal con un cartel con tu nombre. Tarifa fija de $10 USD hasta tu hotel o crucero.',
      h1Title: 'Traslado Aeropuerto de Lúxor (LXR)',
      tagline: 'Bienvenida VIP en la terminal con cartel de bienvenida, seguimiento de vuelo y traslado directo por solo $10 USD.',
      itinerary: [
        { step: 1, title: 'Seguimiento del vuelo', time: 'Aterrizaje', desc: 'Monitoreamos tu vuelo para ajustar la hora sin coste extra.' },
        { step: 2, title: 'Bienvenida en la terminal', time: '+15 min', desc: 'Chófer con cartel con tu nombre en la sala de llegadas.' },
        { step: 3, title: 'Ayuda con el equipaje', time: '+20 min', desc: 'Acompañamiento al coche con aire acondicionado.' },
        { step: 4, title: 'Llegada a tu hotel o barco', time: '+35 min', desc: 'Llegada cómoda y directa. Pago en efectivo.' },
      ],
      faqs: [
        { q: '¿Cuánto cuesta el traslado desde el aeropuerto de Lúxor?', a: 'Precio fijo de $10 USD en sedán privado y $15 USD en van HiAce.' },
      ],
    },
    ar: {
      searchKeyword: 'توصيل مطار الأقصر الدولي',
      metaTitle: 'استقبال مطار الأقصر الدولي (LXR) | سائق خاص مع لافتة ترحيب ($10)',
      metaDesc: 'تجنب مساومات التاكسي في مطار الأقصر الدولي (LXR). سائقك الخاص ينتظرك في صالة الوصول مع لافتة باسمك. سعر ثابت 10$ دولار فقط إلى أي فندق أو كروز في الأقصر.',
      h1Title: 'استقبال وتوصيل مطار الأقصر الدولي (LXR)',
      tagline: 'استقبال VIP داخل صالة الوصول، تتبع الرحلة، وتوصيل مباشر إلى فندقك أو الكروز بسعر 10$ دولار فقط.',
      itinerary: [
        { step: 1, title: 'متابعة موعد هبوط الطائرة', time: 'الهبوط', desc: 'نتابع رقم الرحلة لتعديل موعد الاستقبال تلقائياً في حال وجود أي تأخير.' },
        { step: 2, title: 'استقبال VIP في صالة الوصول', time: '+15 دقيقة', desc: 'سائقك بانتظارك فور خروجك من فحص الحقائب حاملاً لافتة ترحيب باسمك.' },
        { step: 3, title: 'المساعدة في الحقائب ومرافقتك للسيارة', time: '+20 دقيقة', desc: 'سيارة مكيفة ومجهزة مسبقاً لراحتك.' },
        { step: 4, title: 'توصيل مباشر إلى الفندق أو الكروز', time: '+35 دقيقة', desc: 'توصيل سريع لباب فندقك أو مرسى الكروز في الأقصر والدفع نقداً 10$ فقط.' },
      ],
      faqs: [
        { q: 'أين ينتظرني السائق في مطار الأقصر؟', a: 'ينتظرك السائق داخل صالة الوصول مباشرة بعد بوابة الخروج من الجمارك حاملاً لافتة واضحة باسمك.' },
        { q: 'كم تكلفة الاستقبال من مطار الأقصر؟', a: '10$ دولار فقط للسيارة السيدان الخاصة (1 إلى 3 ركاب) و15$ لفان تويوتا هايس (حتى 10 ركاب).' },
      ],
    },
  },
}

function formatHighIntentTitle(slug: string, lang: Language): { title: string; keyword: string; desc: string } {
  const slugTitles: Record<string, { en: string; ar: string; de: string; fr: string; es: string; it: string; zh: string }> = {
    'luxor-hurghada': {
      en: 'Private Transfer Luxor to Hurghada | Private Car & HiAce Van',
      de: 'Privater Transfer Luxor nach Hurghada | Auto & Van',
      fr: 'Transfert Privé Louxor vers Hurghada | Voiture & Van',
      es: 'Traslado Privado Lúxor a Hurghada | Coche & Van',
      it: 'Transfer Privato Luxor a Hurghada | Auto & Van',
      zh: '卢克索到赫尔格达专属包车 | 轿车与商务车',
      ar: 'توصيل سياحي خاص من الأقصر إلى الغردقة | سيارة وفان',
    },
    'luxor-marsa-alam': {
      en: 'Private Transfer Luxor to Marsa Alam | Red Sea Resort Chauffeur',
      de: 'Privater Transfer Luxor nach Marsa Alam | Rotes Meer Chauffeur',
      fr: 'Transfert Privé Louxor vers Marsa Alam | Chauffeur Mer Rouge',
      es: 'Traslado Privado Lúxor a Marsa Alam | Chófer Mar Rojo',
      it: 'Transfer Privato Luxor a Marsa Alam | Autista Mar Rosso',
      zh: '卢克索到马萨阿拉姆专属包车 | 红海度假直达',
      ar: 'توصيل سياحي خاص من الأقصر إلى مرسى علم | سيارة حديثة',
    },
    'aswan-marsa-alam': {
      en: 'Private Transfer Aswan to Marsa Alam | Direct Desert Highway Car',
      de: 'Privater Transfer Assuan nach Marsa Alam | Direkter Chauffeur',
      fr: 'Transfert Privé Assouan vers Marsa Alam | Voiture Directe',
      es: 'Traslado Privado Asuán a Marsa Alam | Coche Directo',
      it: 'Transfer Privato Assuan a Marsa Alam | Auto Privata',
      zh: '阿斯旺到马萨阿拉姆专属包车 | 沙漠公路直达',
      ar: 'توصيل خاص من أسوان إلى مرسى علم | سيارة سياحية مكيفة',
    },
    'luxor-cairo': {
      en: 'Private Transfer Luxor to Cairo | Long-Distance Executive Chauffeur',
      de: 'Privater Transfer Luxor nach Kairo | Langstrecken-Chauffeur',
      fr: 'Transfert Privé Louxor vers Le Caire | Chauffeur Longue Distance',
      es: 'Traslado Privado Lúxor a El Cairo | Chófer Larga Distancia',
      it: 'Transfer Privato Luxor a Il Cairo | Autista Lunga Distanza',
      zh: '卢克索到开罗专属长途包车 | 豪华行政司导',
      ar: 'توصيل سياحي خاص من الأقصر إلى القاهرة | سيارة وسائق محترف',
    },
    'aswan-airport': {
      en: 'Aswan Airport Transfer (ASW) | Private Meet & Greet Chauffeur',
      de: 'Flughafentransfer Assuan (ASW) | Privater Chauffeur mit Namensschild',
      fr: 'Transfert Aéroport d’Assouan (ASW) | Accueil Privé Chauffeur',
      es: 'Traslado Aeropuerto de Asuán (ASW) | Chófer Privado con Cartel',
      it: 'Transfer Aeroporto di Assuan (ASW) | Accoglienza Privata',
      zh: '阿斯旺机场专属接送机 (ASW) | 举牌接驾司导',
      ar: 'استقبال وتوصيل مطار أسوان الدولي (ASW) | سائق خاص مع لافتة ترحيب',
    },
    'hurghada-airport': {
      en: 'Hurghada Airport Transfer (HRG) | Private Hotel & Resort Chauffeur',
      de: 'Flughafentransfer Hurghada (HRG) | Privater Hotel & Resort Chauffeur',
      fr: 'Transfert Aéroport d’Hurghada (HRG) | Chauffeur Privé Hôtel & Resort',
      es: 'Traslado Aeropuerto de Hurghada (HRG) | Chófer Privado a Hotel',
      it: 'Transfer Aeroporto di Hurghada (HRG) | Autista Privato Hotel & Resort',
      zh: '赫尔格达机场专属接送机 (HRG) | 红海度假村专属直达',
      ar: 'استقبال وتوصيل مطار الغردقة الدولي (HRG) | سائق خاص للفنادق والمنتجعات',
    },
    'luxor-hot-air-balloon': {
      en: 'Luxor Sunrise Hot Air Balloon Ride | VIP Flight & Hotel Transfers',
      de: 'Luxor Heißluftballon zum Sonnenaufgang | VIP-Flug & Transfers',
      fr: 'Vol en Montgolfière au Lever du Soleil à Louxor | Vol VIP & Transferts',
      es: 'Paseo en Globo Aerostático al Amanecer en Lúxor | Vuelo VIP & Traslados',
      it: 'Giro in Mongolfiera all’Alba a Luxor | Volo VIP & Transfer',
      zh: '卢克索日出热气球体验 | VIP 飞行与酒店门到门接送',
      ar: 'رحلة منطاد الهواء الساخن عند شروق الشمس بالأقصر | طيران VIP مع التوصيل',
    },
    'luxor-over-day-tour': {
      en: 'Luxor East & West Bank Day Tour | Private Chauffeur & Temples',
      de: 'Luxor Tagestour Ost- & Westufer | Privater Chauffeur & Tempel',
      fr: 'Excursion d’une Journée à Louxor | Chauffeur Privé Rives Est et Ouest',
      es: 'Tour de un Día en Lúxor | Chófer Privado Orilla Oriental y Occidental',
      it: 'Tour Giornaliero a Luxor | Autista Privato Rive Est e Ovest',
      zh: '卢克索东西两岸全日包车游览 | 专属司导随行带您畅游神庙与帝王谷',
      ar: 'جولة سياحية خاصة ليوم كامل في الأقصر | البر الشرقي والغربي والمعابد',
    },
    'aswan-over-day-tour': {
      en: 'Aswan Private Day Tour | Philae Temple, High Dam & Obelisk Chauffeur',
      de: 'Assuan Private Tagestour | Philae-Tempel, Hochdamm & Obelisk Chauffeur',
      fr: 'Excursion d’une Journée à Assouan | Temple de Philae, Haut Barrage & Obélisque',
      es: 'Tour Privado de un Día en Asuán | Templo de File, Presa Alta y Obelisco',
      it: 'Tour Privato Giornaliero ad Assuan | Tempio di File, Alta Diga e Obelisco',
      zh: '阿斯旺专属全日包车游览 | 菲莱神庙、阿斯旺大坝与未完成方尖碑',
      ar: 'جولة سياحية خاصة ليوم كامل في أسوان | معبد فيلة والسد العالي والمسلة',
    },
    'luxor-aswan-temple-route': {
      en: 'Luxor to Aswan Temple Route Transfer | Edfu & Kom Ombo Stops Included',
      de: 'Luxor nach Assuan Tempelroute Transfer | Inklusive Edfu & Kom Ombo',
      fr: 'Transfert Louxor vers Assouan avec Arrêts Temples | Edfou & Kom Ombo',
      es: 'Traslado Lúxor a Asuán con Paradas en Templos | Edfu y Kom Ombo Incluidos',
      it: 'Transfer Luxor ad Assuan con Soste ai Templi | Edfu e Kom Ombo Inclusi',
      zh: '卢克索至阿斯旺神庙文化专线包车 | 经停埃德夫神庙与双神庙',
      ar: 'توصيل الأقصر إلى أسوان عبر طريق المعابد | يشمل التوقف في إدفو وكوم أمبو',
    },
  }

  const custom = slugTitles[slug]?.[lang] || slugTitles[slug]?.en
  if (custom) {
    return {
      title: `${custom} | Submarina Trips`,
      keyword: custom.split('|')[0].trim(),
      desc: `Book ${custom.split('|')[0].trim()} with Submarina Trips. Door-to-door private chauffeur, modern AC fleet, fixed cash USD rates, and zero advance deposit.`,
    }
  }

  const cleanName = slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  return {
    title: `Private Transfer ${cleanName} | Submarina Trips`,
    keyword: `Private transfer ${cleanName}`,
    desc: `Book private transfer ${cleanName} with Submarina Trips. Door-to-door pickup, modern AC sedan or HiAce van, fixed cash USD rates.`,
  }
}

// Fallback helper to construct high-intent SEO content for any trip slug
export function getTripSeoContent(slug: string, lang: Language): LocalizedSeoContent {
  const specific = TRIP_SEO_DATA[slug]?.[lang]
  if (specific) return specific

  const dynamicInfo = formatHighIntentTitle(slug, lang)

  return {
    searchKeyword: dynamicInfo.keyword,
    metaTitle: dynamicInfo.title,
    metaDesc: dynamicInfo.desc,
    h1Title: dynamicInfo.keyword,
    tagline: '100% Fixed Cash USD Rates · Complimentary Meet & Greet · Zero Deposit Required',
    itinerary: [
      { step: 1, title: 'Pickup & VIP Meet & Greet', time: '0 min', desc: 'Personal chauffeur meets you with a customized name sign.' },
      { step: 2, title: 'Comfortable Private Highway Transit', time: 'En route', desc: 'Enjoy freezing air conditioning, chilled water, and safe licensed driving.' },
      { step: 3, title: 'Direct Drop-Off at Destination', time: 'Arrival', desc: 'Direct hotel, cruise dock, or airport check-in drop-off.' },
    ],
    faqs: [
      { q: 'How does payment work?', a: 'You pay your driver directly in cash upon drop-off (USD, EUR, or EGP). No credit card or deposit is needed.' },
      { q: 'Is Meet & Greet included?', a: 'Yes! Your chauffeur holds a personalized name sign at your pickup location.' },
    ],
  }
}
