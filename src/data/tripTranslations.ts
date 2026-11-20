import { TripCard } from './trips'
import { Language } from '../context/I18nContext'

export interface LocalizedTripData {
  title: string
  pickup: string
  dropoff: string
  duration: string
  distance: string
  badge?: string
  description: string
  highlights: string[]
  landmarks?: string[]
}

export const TRIP_TRANSLATIONS: Record<string, Record<Language, LocalizedTripData>> = {
  // 1. Luxor ↔ Aswan
  'luxor-aswan': {
    en: {
      title: 'Luxor ↔ Aswan',
      pickup: 'Luxor (Hotel / Cruise / Airport)',
      dropoff: 'Aswan (Hotel / Cruise / Airport)',
      duration: '3.5 - 4 hrs (or full day with temple stops)',
      distance: '235 km scenic Nile Valley highway',
      badge: 'Popular Route',
      description: 'Direct comfortable private transfer along the Nile Valley between Luxor and Aswan with optional temple sightseeing stops.',
      highlights: [
        'Complimentary "Meet & Greet" service',
        'Freezing air conditioning & chilled bottled water',
        'Door-to-door hotel / cruise transfer',
        'Flexible stops for tea, photos & refreshments'
      ]
    },
    zh: {
      title: '卢克索 ↔ 阿斯旺',
      pickup: '卢克索（酒店 / 游轮 / 机场）',
      dropoff: '阿斯旺（酒店 / 游轮 / 机场）',
      duration: '3.5 - 4 小时（包含神庙游览可为全天）',
      distance: '235 公里尼罗河谷景观公路',
      badge: '热门专线',
      description: '卢克索与阿斯旺之间舒适的尼罗河谷私人包车接送，可按需求在沿途神庙停留参观拍照。',
      highlights: [
        '免费尊享举牌接机/接送服务',
        '强劲冷气与冰镇瓶装纯净水',
        '酒店及尼罗河游轮门到门无缝接送',
        '行程自由灵活，随停小憩或拍照'
      ]
    },
    fr: {
      title: 'Louxor ↔ Assouan',
      pickup: 'Louxor (Hôtel / Croisière / Aéroport)',
      dropoff: 'Assouan (Hôtel / Croisière / Aéroport)',
      duration: '3,5 - 4 h (ou journée complète avec arrêts temples)',
      distance: '235 km sur la route pittoresque de la vallée du Nil',
      badge: 'Itinéraire Populaire',
      description: 'Transfert privé confortable le long de la vallée du Nil entre Louxor et Assouan, avec arrêts optionnels aux temples.',
      highlights: [
        'Service d\'accueil personnalisé "Meet & Greet"',
        'Climatisation puissante et bouteilles d\'eau fraîche',
        'Transfert porte-à-porte hôtel / bateau de croisière',
        'Arrêts photos et rafraîchissements selon vos envies'
      ]
    },
    de: {
      title: 'Luxor ↔ Assuan',
      pickup: 'Luxor (Hotel / Kreuzfahrtschiff / Flughafen)',
      dropoff: 'Assuan (Hotel / Kreuzfahrtschiff / Flughafen)',
      duration: '3,5 - 4 Std. (oder ganztägig mit Tempelstopps)',
      distance: '235 km malerische Nil-Tal-Route',
      badge: 'Beliebte Route',
      description: 'Bequemer privater Chauffeurtransfer entlang des Niltals zwischen Luxor und Assuan mit optionalen Tempelbesichtigungen.',
      highlights: [
        'Kostenloser persönlicher Begrüßungsservice mit Namensschild',
        'Eiskalte Klimaanlage und gekühltes Flaschenwasser',
        'Tür-zu-Tür-Transfer für Hotel und Nilkreuzfahrtschiff',
        'Flexible Fotostopps und Erfrischungspausen'
      ]
    },
    it: {
      title: 'Luxor ↔ Assuan',
      pickup: 'Luxor (Hotel / Nave da Crociera / Aeroporto)',
      dropoff: 'Assuan (Hotel / Nave da Crociera / Aeroporto)',
      duration: '3,5 - 4 ore (o giornata intera con soste ai templi)',
      distance: '235 km autostrada panoramica della Valle del Nilo',
      badge: 'Tratta Più Richiesta',
      description: 'Trasferimento privato confortevole lungo la Valle del Nilo tra Luxor e Assuan, con soste panoramiche opzionali.',
      highlights: [
        'Servizio di benvenuto personalizzato "Meet & Greet"',
        'Aria condizionata eccellente e acqua minerale fresca',
        'Trasferimento porta a porta da hotel o nave da crociera',
        'Soste flessibili per foto, tè e ristoro lungo il percorso'
      ]
    },
    es: {
      title: 'Lúxor ↔ Asuán',
      pickup: 'Lúxor (Hotel / Crucero / Aeropuerto)',
      dropoff: 'Asuán (Hotel / Crucero / Aeropuerto)',
      duration: '3.5 - 4 hrs (o día completo con templos)',
      distance: '235 km por el pintoresco Valle del Nilo',
      badge: 'Ruta Popular',
      description: 'Traslado privado directo y confortable por el Valle del Nilo entre Lúxor y Asuán con paradas opcionales en templos.',
      highlights: [
        'Servicio de bienvenida personalizado con cartel de nombre',
        'Aire acondicionado potente y agua embotellada fría',
        'Traslado puerta a puerta en hotel o crucero',
        'Paradas flexibles para fotos, café y descanso'
      ]
    },
    ar: {
      title: 'الأقصر ↔ أسوان',
      pickup: 'الأقصر (فندق / كروز نايل / مطار)',
      dropoff: 'أسوان (فندق / كروز نايل / مطار)',
      duration: '3.5 - 4 ساعات (أو يوم كامل مع المعابد)',
      distance: '235 كم طريق وادي النيل السريع',
      badge: 'الأكثر طلباً',
      description: 'رحلة خاصة مريحة وفاخرة على طول وادي النيل بين الأقصر وأسوان مع إمكانية التوقف في المعابد الأثرية.',
      highlights: [
        'خدمة استقبال مجانية بلافتة تحمل اسم الضيف',
        'تكييف فائق ومياه معدنية مثلجة مجانية',
        'توصيل من الباب للباب للفنادق والمراكب النيلية',
        'مرونة تامة في التوقف للصور والاستراحة'
      ]
    }
  },

  // 2. Luxor ↔ Hurghada
  'luxor-hurghada': {
    en: {
      title: 'Luxor ↔ Hurghada',
      pickup: 'Luxor (City / Airport / Hotel)',
      dropoff: 'Hurghada / El Gouna (Resort / Airport)',
      duration: '4 - 4.5 hrs',
      distance: '310 km desert highway',
      badge: 'Red Sea Connection',
      description: 'Smooth desert transfer connecting the historical capital of Luxor straight to your coastal Red Sea beach resort in Hurghada or El Gouna.',
      highlights: [
        'Complimentary "Meet & Greet" service',
        'Police & checkpoint clearance across Egypt',
        'Direct resort drop-off at any hotel',
        'Safe licensed highway driver'
      ]
    },
    zh: {
      title: '卢克索 ↔ 赫尔格达',
      pickup: '卢克索（市区 / 机场 / 酒店）',
      dropoff: '赫尔格达 / 艾尔古纳（度假村 / 机场）',
      duration: '4 - 4.5 小时',
      distance: '310 公里红海沙漠高速公路',
      badge: '红海直达专线',
      description: '从千年古都卢克索平稳直达赫尔格达或艾尔古纳红海度假胜地，畅享无缝陆路专车出行。',
      highlights: [
        '免费尊享举牌接驾服务',
        '正规旅游通行资质，全线检查站快速通关',
        '直达任何红海度假村大堂门前',
        '经验丰富的持证高速老司机'
      ]
    },
    fr: {
      title: 'Louxor ↔ Hurghada',
      pickup: 'Louxor (Ville / Aéroport / Hôtel)',
      dropoff: 'Hurghada / El Gouna (Hôtel / Aéroport)',
      duration: '4 - 4,5 h',
      distance: '310 km route du désert',
      badge: 'Liaison Mer Rouge',
      description: 'Transfert direct et serein reliant les merveilles de Louxor aux plages de la mer Rouge à Hurghada ou El Gouna.',
      highlights: [
        'Service d\'accueil "Meet & Greet" inclus',
        'Autorisations de police et passage rapide aux postes de contrôle',
        'Dépôt direct au hall de votre hôtel ou resort',
        'Chauffeur professionnel agréé tourisme'
      ]
    },
    de: {
      title: 'Luxor ↔ Hurghada',
      pickup: 'Luxor (Stadt / Flughafen / Hotel)',
      dropoff: 'Hurghada / El Gouna (Resort / Flughafen)',
      duration: '4 - 4,5 Std.',
      distance: '310 km Wüstenautobahn',
      badge: 'Rote-Meer-Verbindung',
      description: 'Direkter, entspannter Wüstentransfer von der Kulturstadt Luxor direkt zu Ihrem Strandresort in Hurghada oder El Gouna.',
      highlights: [
        'Kostenloser Abholservice mit Namensschild',
        'Offizielle Tourismuslizenz für freie Fahrt an Kontrollpunkten',
        'Direkte Ankunft an der Rezeption Ihres Resorts',
        'Sicherer und lizensierter Fernfahrer'
      ]
    },
    it: {
      title: 'Luxor ↔ Hurghada',
      pickup: 'Luxor (Città / Aeroporto / Hotel)',
      dropoff: 'Hurghada / El Gouna (Resort / Aeroporto)',
      duration: '4 - 4,5 ore',
      distance: '310 km autostrada nel deserto',
      badge: 'Collegamento Mar Rosso',
      description: 'Trasferimento privato confortevole che collega Luxor direttamente ai resort sul Mar Rosso di Hurghada o El Gouna.',
      highlights: [
        'Servizio di benvenuto "Meet & Greet" incluso',
        'Autorizzazioni turistiche e passaggi di controllo rapidi',
        'Arrivo diretto alla porta del vostro resort',
        'Autista professionista esperto e fidato'
      ]
    },
    es: {
      title: 'Lúxor ↔ Hurghada',
      pickup: 'Lúxor (Ciudad / Aeropuerto / Hotel)',
      dropoff: 'Hurghada / El Gouna (Resort / Aeropuerto)',
      duration: '4 - 4.5 hrs',
      distance: '310 km autopista del desierto',
      badge: 'Conexión Mar Rojo',
      description: 'Traslado privado cómodo desde la histórica Lúxor directamente a su hotel o resort frente al Mar Rojo en Hurghada.',
      highlights: [
        'Servicio de bienvenida personalizado con cartel',
        'Permisos oficiales y control policial rápido',
        'Llegada directa al lobby de su resort',
        'Conductor turístico profesional y seguro'
      ]
    },
    ar: {
      title: 'الأقصر ↔ الغردقة',
      pickup: 'الأقصر (المدينة / المطار / الفندق)',
      dropoff: 'الغردقة / الجونة (المنتجع / المطار)',
      duration: '4 - 4.5 ساعات',
      distance: '310 كم طريق صحراوي سريع',
      badge: 'خط البحر الأحمر',
      description: 'انتقال خاص ومريح وسريع من معالم الأقصر مباشرة إلى منتجعات وشواطئ الغردقة والجونة.',
      highlights: [
        'خدمة استقبال مجانية باسم العميل',
        'تصاريح سياحية وأمنية رسمية لعبور الكمائن',
        'توصيل حتى باب المنتجع أو الفندق',
        'سائق محترف ومرخص للطرق السريعة'
      ]
    }
  },

  // 3. Luxor ↔ Marsa Alam
  'luxor-marsa-alam': {
    en: {
      title: 'Luxor ↔ Marsa Alam',
      pickup: 'Luxor (City / Hotel / Cruise)',
      dropoff: 'Marsa Alam / Port Ghalib (Resort)',
      duration: '5 - 5.5 hrs',
      distance: '360 km eastern desert route',
      badge: 'Coastal Transfer',
      description: 'Private long-distance journey through the dramatic Eastern Desert mountains directly to the pristine coral beaches of Marsa Alam.',
      highlights: [
        'Complimentary "Meet & Greet" service',
        'Spacious modern sedan or VIP luxury car',
        'Safe rest stops on desert highway',
        'Direct hotel & diving resort drop-off'
      ]
    },
    zh: {
      title: '卢克索 ↔ 马萨阿拉姆',
      pickup: '卢克索（市区 / 酒店 / 游轮）',
      dropoff: '马萨阿拉姆 / 加利卜港（度假村）',
      duration: '5 - 5.5 小时',
      distance: '360 公里东部沙漠景观公路',
      badge: '潜水胜地专线',
      description: '穿越壮美东部沙漠群山，由卢克索直达顶级潜水胜地马萨阿拉姆与加利卜港珊瑚海滩。',
      highlights: [
        '免费尊享举牌接机/接驳服务',
        '宽敞现代轿车或VIP豪华专车',
        '沙漠公路中途安全舒适休息站',
        '直达潜水度假村及海滨酒店大堂'
      ]
    },
    fr: {
      title: 'Louxor ↔ Marsa Alam',
      pickup: 'Louxor (Ville / Hôtel / Bateau)',
      dropoff: 'Marsa Alam / Port Ghalib (Hôtel)',
      duration: '5 - 5,5 h',
      distance: '360 km route du désert oriental',
      badge: 'Transfert Côtier',
      description: 'Voyage privé à travers les montagnes du désert oriental jusqu\'aux magnifiques récifs coralliens de Marsa Alam.',
      highlights: [
        'Accueil personnalisé avec pancarte nominative',
        'Berline moderne et spacieuse ou véhicule VIP',
        'Pauses sécurisées sur les aires d\'autoroute',
        'Dépôt direct à votre hôtel ou club de plongée'
      ]
    },
    de: {
      title: 'Luxor ↔ Marsa Alam',
      pickup: 'Luxor (Stadt / Hotel / Nilkreuzfahrt)',
      dropoff: 'Marsa Alam / Port Ghalib (Resort)',
      duration: '5 - 5,5 Std.',
      distance: '360 km Route durch die östliche Wüste',
      badge: 'Küstentransfer',
      description: 'Privater Langstreckentransfer durch das Wüstengebirge direkt an die unberührten Strände und Tauchreviere von Marsa Alam.',
      highlights: [
        'Kostenloser Meet & Greet Service',
        'Moderner geräumiger Sedan oder VIP-Luxuswagen',
        'Sichere Zwischenstopps für Kaffee und Entspannung',
        'Direkter Transfer zum Hotel oder Tauchresort'
      ]
    },
    it: {
      title: 'Luxor ↔ Marsa Alam',
      pickup: 'Luxor (Città / Hotel / Nave da Crociera)',
      dropoff: 'Marsa Alam / Port Ghalib (Resort)',
      duration: '5 - 5,5 ore',
      distance: '360 km rotta nel deserto orientale',
      badge: 'Transfer Costiero',
      description: 'Viaggio privato tra le montagne del deserto verso le meravigliose barriere coralline di Marsa Alam.',
      highlights: [
        'Accoglienza gratuita con cartello nominativo',
        'Auto moderna e confortevole o classe VIP',
        'Soste sicure lungo il tragitto',
        'Arrivo diretto al vostro resort o centro immersioni'
      ]
    },
    es: {
      title: 'Lúxor ↔ Marsa Alam',
      pickup: 'Lúxor (Ciudad / Hotel / Crucero)',
      dropoff: 'Marsa Alam / Port Ghalib (Resort)',
      duration: '5 - 5.5 hrs',
      distance: '360 km ruta del desierto oriental',
      badge: 'Traslado Costero',
      description: 'Traslado privado de larga distancia a través del desierto hacia las idílicas playas de buceo de Marsa Alam.',
      highlights: [
        'Servicio de bienvenida gratuito con su nombre',
        'Sedán moderno o vehículo de lujo VIP',
        'Paradas de descanso seguras en el camino',
        'Llegada directa al hotel o resort de buceo'
      ]
    },
    ar: {
      title: 'الأقصر ↔ مرسى علم',
      pickup: 'الأقصر (المدينة / الفندق / الكروز)',
      dropoff: 'مرسى علم / بورت غالب (المنتجع)',
      duration: '5 - 5.5 ساعات',
      distance: '360 كم طريق الصحراء الشرقية',
      badge: 'توصيل ساحلي',
      description: 'رحلة خاصة عبر جبال الصحراء الشرقية مباشرة إلى شواطئ ومنتجعات الغوص الفاخرة بمرسى علم وبورت غالب.',
      highlights: [
        'خدمة استقبال مجانية بلافتة اسم الضيف',
        'سيارات سيدان حديثة وسيارات VIP فاخرة',
        'استراحات آمنة ونظيفة على الطريق السريع',
        'توصيل مباشر إلى باب منتجع الغوص'
      ]
    }
  },

  // 4. Aswan ↔ Marsa Alam
  'aswan-marsa-alam': {
    en: {
      title: 'Aswan ↔ Marsa Alam',
      pickup: 'Aswan (Hotel / Cruise / Airport)',
      dropoff: 'Marsa Alam (Resort / Port Ghalib)',
      duration: '5.5 - 6 hrs',
      distance: '370 km scenic desert route',
      badge: 'Direct Link',
      description: 'Travel effortlessly from the banks of Lake Nasser and Aswan straight to your Red Sea diving retreat in Marsa Alam.',
      highlights: [
        'Complimentary "Meet & Greet" service',
        'Experienced long-distance desert driver',
        'Chilled bottled water & refreshing AC',
        'Door-to-door transfer without airport delays'
      ]
    },
    zh: {
      title: '阿斯旺 ↔ 马萨阿拉姆',
      pickup: '阿斯旺（酒店 / 游轮 / 机场）',
      dropoff: '马萨阿拉姆（度假村 / 加利卜港）',
      duration: '5.5 - 6 小时',
      distance: '370 公里沙漠风光线',
      badge: '尼罗河至红海',
      description: '告别繁琐转机，乘私人专车从阿斯旺与纳赛尔湖畔轻松直达马萨阿拉姆红海度假村。',
      highlights: [
        '免费尊享举牌接驾服务',
        '经验丰富的长途沙漠持证司机',
        '冰镇纯净水与强劲凉爽空调',
        '省去机场候机折腾，门到门直达'
      ]
    },
    fr: {
      title: 'Assouan ↔ Marsa Alam',
      pickup: 'Assouan (Hôtel / Bateau / Aéroport)',
      dropoff: 'Marsa Alam (Hôtel / Port Ghalib)',
      duration: '5,5 - 6 h',
      distance: '370 km itinéraire désertique',
      badge: 'Liaison Directe',
      description: 'Voyagez en toute sérénité depuis les rives du lac Nasser à Assouan directement vers votre resort à Marsa Alam.',
      highlights: [
        'Accueil personnalisé inclus',
        'Chauffeur expérimenté sur les routes du désert',
        'Bouteilles d\'eau fraîche et climatisation optimale',
        'Service porte-à-porte sans files d\'attente d\'aéroport'
      ]
    },
    de: {
      title: 'Assuan ↔ Marsa Alam',
      pickup: 'Assuan (Hotel / Schiff / Flughafen)',
      dropoff: 'Marsa Alam (Resort / Port Ghalib)',
      duration: '5,5 - 6 Std.',
      distance: '370 km landschaftliche Wüstenroute',
      badge: 'Direktverbindung',
      description: 'Reisen Sie entspannt von Assuan und dem Nassersee direkt zu Ihrem Strand- und Tauchurlaub am Roten Meer.',
      highlights: [
        'Kostenloser Meet & Greet Service',
        'Erfahrener Fernfahrer für Wüstenstrecken',
        'Kühles Mineralwasser und beste Klimatisierung',
        'Tür-zu-Tür-Transfer ohne Flughafenstress'
      ]
    },
    it: {
      title: 'Assuan ↔ Marsa Alam',
      pickup: 'Assuan (Hotel / Nave / Aeroporto)',
      dropoff: 'Marsa Alam (Resort / Port Ghalib)',
      duration: '5,5 - 6 ore',
      distance: '370 km rotta desertica panoramica',
      badge: 'Collegamento Diretto',
      description: 'Dalle rive del lago Nasser ad Assuan direttamente al vostro villaggio turistico a Marsa Alam senza attese.',
      highlights: [
        'Servizio di accoglienza personalizzato',
        'Autista esperto sulle lunghe tratte del deserto',
        'Acqua minerale fresca e climatizzazione eccellente',
        'Transfer porta a porta in totale relax'
      ]
    },
    es: {
      title: 'Asuán ↔ Marsa Alam',
      pickup: 'Asuán (Hotel / Crucero / Aeropuerto)',
      dropoff: 'Marsa Alam (Resort / Port Ghalib)',
      duration: '5.5 - 6 hrs',
      distance: '370 km ruta panorámica del desierto',
      badge: 'Enlace Directo',
      description: 'Viaje sin complicaciones desde Asuán directamente a su resort de descanso y buceo en Marsa Alam.',
      highlights: [
        'Servicio de recepción con cartel de bienvenida',
        'Conductor experimentado en carreteras del desierto',
        'Agua embotellada fresca y aire acondicionado',
        'Traslado puerta a puerta sin estrés de aeropuertos'
      ]
    },
    ar: {
      title: 'أسوان ↔ مرسى علم',
      pickup: 'أسوان (الفندق / الكروز / المطار)',
      dropoff: 'مرسى علم (المنتجع / بورت غالب)',
      duration: '5.5 - 6 ساعات',
      distance: '370 كم طريق صحراوي سياحي',
      badge: 'ربط مباشر',
      description: 'سفر هادئ ومريح من ضفاف نيل أسوان وبحيرة ناصر مباشرة إلى منتجعات الغوص بالبحر الأحمر.',
      highlights: [
        'خدمة استقبال مجانية بالاسم',
        'سائق ذو خبرة عالية في الطرق الصحراوية الطويلة',
        'تكييف ممتاز ومياه شرب مثلجة',
        'توصيل من الباب للباب دون عناء المطارات'
      ]
    }
  },

  // 5. Luxor ↔ Cairo
  'luxor-cairo': {
    en: {
      title: 'Luxor ↔ Cairo',
      pickup: 'Luxor (City / Hotel / Airport)',
      dropoff: 'Cairo / Giza (Hotel / Airport / Pyramids)',
      duration: '8 - 9 hrs',
      distance: '650 km eastern desert expressway',
      badge: 'VIP Long Distance',
      description: 'Exclusive private long-distance chauffeured transfer from Upper Egypt straight to the capital Cairo or Giza Pyramids.',
      highlights: [
        'Complimentary "Meet & Greet" service',
        'Avoid crowded airports and train stations',
        'Flexible breaks for coffee, lunch & stretching',
        'VIP Toyota HiAce or Luxury sedan'
      ]
    },
    zh: {
      title: '卢克索 ↔ 开罗',
      pickup: '卢克索（市区 / 酒店 / 机场）',
      dropoff: '开罗 / 吉萨（酒店 / 机场 / 金字塔景区）',
      duration: '8 - 9 小时',
      distance: '650 公里东部沙漠高速干线',
      badge: 'VIP 长途专线',
      description: '尊享上埃及直达首都开罗或吉萨金字塔的专属长途商务专车，全程舒适静谧。',
      highlights: [
        '免费尊享举牌接驾服务',
        '告别拥挤吵闹的机场与火车站',
        '沿途随心停靠用餐、喝咖啡与休息活动',
        'VIP 丰田海狮豪华中巴或高级商务轿车'
      ]
    },
    fr: {
      title: 'Louxor ↔ Le Caire',
      pickup: 'Louxor (Ville / Hôtel / Aéroport)',
      dropoff: 'Le Caire / Gizeh (Hôtel / Aéroport / Pyramides)',
      duration: '8 - 9 h',
      distance: '650 km autoroute du désert oriental',
      badge: 'VIP Longue Distance',
      description: 'Transfert privé longue distance avec chauffeur exclusif reliant Louxor directement au Caire ou aux Pyramides de Gizeh.',
      highlights: [
        'Service d\'accueil "Meet & Greet" offert',
        'Évitez la foule des aéroports et des gares',
        'Pauses flexibles pour déjeuner, café et détente',
        'Véhicule VIP Toyota HiAce ou berline grand confort'
      ]
    },
    de: {
      title: 'Luxor ↔ Kairo',
      pickup: 'Luxor (Stadt / Hotel / Flughafen)',
      dropoff: 'Kairo / Gizeh (Hotel / Flughafen / Pyramiden)',
      duration: '8 - 9 Std.',
      distance: '650 km Wüsten-Schnellstraße',
      badge: 'VIP-Langstrecke',
      description: 'Exklusiver privater Chauffeur-Fernservice von Oberägypten direkt in die Hauptstadt Kairo oder zu den Pyramiden von Gizeh.',
      highlights: [
        'Kostenloser Begrüßungsservice mit Namensschild',
        'Volle Unabhängigkeit von überfüllten Zügen und Inlandsflügen',
        'Freie Pausen für Mittagessen, Kaffee und Erholung',
        'VIP Toyota HiAce Van oder luxuriöse Reiselimousine'
      ]
    },
    it: {
      title: 'Luxor ↔ Il Cairo',
      pickup: 'Luxor (Città / Hotel / Aeroporto)',
      dropoff: 'Il Cairo / Giza (Hotel / Aeroporto / Piramidi)',
      duration: '8 - 9 ore',
      distance: '650 km autostrada orientale',
      badge: 'Lunga Distanza VIP',
      description: 'Viaggio privato esclusivo con autista dall\'Alto Egitto direttamente al Cairo o alle Piramidi di Giza.',
      highlights: [
        'Accoglienza gratuita personalizzata all\'arrivo',
        'Evita code e ritardi in stazioni o aeroporti',
        'Soste flessibili a scelta per pranzo, caffè e relax',
        'Minivan VIP Toyota HiAce o berlina di alta gamma'
      ]
    },
    es: {
      title: 'Lúxor ↔ El Cairo',
      pickup: 'Lúxor (Ciudad / Hotel / Aeropuerto)',
      dropoff: 'El Cairo / Guiza (Hotel / Aeropuerto / Pirámides)',
      duration: '8 - 9 hrs',
      distance: '650 km autopista del desierto',
      badge: 'Larga Distancia VIP',
      description: 'Traslado privado exclusivo de larga distancia desde el Alto Egipto directo a la capital o Pirámides de Guiza.',
      highlights: [
        'Servicio de bienvenida con cartel incluido',
        'Olvídese de las aglomeraciones de trenes o vuelos internos',
        'Paradas a medida para almorzar, tomar café o estirar las piernas',
        'Van VIP Toyota HiAce o sedán de lujo espacioso'
      ]
    },
    ar: {
      title: 'الأقصر ↔ القاهرة',
      pickup: 'الأقصر (المدينة / الفندق / المطار)',
      dropoff: 'القاهرة / الجيزة (الفندق / المطار / الأهرامات)',
      duration: '8 - 9 ساعات',
      distance: '650 كم طريق الصعيد الصحراوي الحر',
      badge: 'سفر VIP فاخر',
      description: 'رحلة سفر خاصة وفاخرة بالسيارة من صعيد مصر مباشرة إلى القاهرة الكبرى وأهرامات الجيزة.',
      highlights: [
        'خدمة استقبال مجانية بلافتة اسم الضيف',
        'تجنب زحام المطارات ومحطات القطارات',
        'مرونة كاملة في التوقف للغداء والقهوة والراحة',
        'تويوتا هاي إيس VIP أو سيارة سيدان حديثة وواسعة'
      ]
    }
  },

  // 6. Aswan Airport (ASW) ↔ City
  'aswan-airport': {
    en: {
      title: 'Aswan International Airport (ASW) ↔ City',
      pickup: 'Aswan Airport (ASW) / Aswan City Hotel',
      dropoff: 'Aswan City Hotel / Aswan Airport (ASW)',
      duration: '30 - 45 min',
      distance: '20 km airport express',
      badge: 'Airport Transfer',
      description: 'Hassle-free airport arrival and departure transfer with guaranteed personal greeting at the terminal.',
      highlights: [
        'Complimentary "Meet & Greet" with personalized name sign',
        'Flight tracking for automatic delay adjustment',
        'Luggage assistance & escort to modern AC vehicle',
        'Direct hotel or Nile cruise drop-off'
      ]
    },
    zh: {
      title: '阿斯旺国际机场 (ASW) ↔ 市区',
      pickup: '阿斯旺机场 (ASW) / 阿斯旺市区酒店',
      dropoff: '阿斯旺市区酒店 / 阿斯旺机场 (ASW)',
      duration: '30 - 45 分钟',
      distance: '20 公里机场快速连接',
      badge: '机场接送',
      description: '无忧阿斯旺机场接送机，司机在大厅内举牌等候，协助搬运行李并直达酒店或游轮。',
      highlights: [
        '免费航站楼内姓名举牌接机服务',
        '实时追踪航班动态，晚点免费等候',
        '行李协助搬运并引领至专属空调专车',
        '直达市区酒店大堂或尼罗河游轮码头'
      ]
    },
    fr: {
      title: 'Aéroport d\'Assouan (ASW) ↔ Ville',
      pickup: 'Aéroport d\'Assouan (ASW) / Hôtel',
      dropoff: 'Hôtel Assouan / Aéroport (ASW)',
      duration: '30 - 45 min',
      distance: '20 km liaison aéroport',
      badge: 'Transfert Aéroport',
      description: 'Transfert serein à l\'arrivée ou au départ de l\'aéroport d\'Assouan avec accueil nominatif dans le terminal.',
      highlights: [
        'Accueil personnalisé gratuit avec pancarte nominative',
        'Suivi des vols en temps réel en cas de retard',
        'Aide aux bagages et véhicule climatisé moderne',
        'Dépose directe à votre hôtel ou bateau de croisière'
      ]
    },
    de: {
      title: 'Flughafen Assuan (ASW) ↔ Stadt',
      pickup: 'Flughafen Assuan (ASW) / Hotel',
      dropoff: 'Hotel Assuan / Flughafen (ASW)',
      duration: '30 - 45 Min.',
      distance: '20 km Flughafentransfer',
      badge: 'Flughafentransfer',
      description: 'Reibungsloser Flughafen-Abhol- und Bringservice mit persönlichem Namensschild direkt im Ankunftsbereich.',
      highlights: [
        'Kostenlose Begrüßung mit Namensschild in der Ankunftshalle',
        'Flugverfolgung: Keine Zusatzkosten bei Verspätung',
        'Gepäckhilfe und Begleitung zum klimatisierten Fahrzeug',
        'Direkter Transfer zum Hotel oder Nilkreuzfahrtschiff'
      ]
    },
    it: {
      title: 'Aeroporto di Assuan (ASW) ↔ Città',
      pickup: 'Aeroporto di Assuan (ASW) / Hotel',
      dropoff: 'Hotel Assuan / Aeroporto (ASW)',
      duration: '30 - 45 min',
      distance: '20 km transfer veloce',
      badge: 'Transfer Aeroporto',
      description: 'Trasferimento aeroportuale impeccabile con accoglienza personalizzata in sala arrivi con cartello col vostro nome.',
      highlights: [
        'Servizio di benvenuto "Meet & Greet" gratuito con cartello',
        'Monitoraggio del volo per ritardi senza costi extra',
        'Assistenza bagagli e vettura moderna con aria condizionata',
        'Dépôt diretto al vostro hotel o banchina della nave'
      ]
    },
    es: {
      title: 'Aeropuerto de Asuán (ASW) ↔ Ciudad',
      pickup: 'Aeropuerto de Asuán (ASW) / Hotel',
      dropoff: 'Hotel Asuán / Aeropuerto (ASW)',
      duration: '30 - 45 min',
      distance: '20 km traslado rápido',
      badge: 'Traslado Aeropuerto',
      description: 'Llegada y salida sin estrés del aeropuerto de Asuán con bienvenida garantizada dentro de la terminal.',
      highlights: [
        'Bienvenida gratuita con cartel personalizado con su nombre',
        'Seguimiento del vuelo en tiempo real ante posibles retrasos',
        'Ayuda con el equipaje y vehículo moderno con clima',
        'Llegada directa a su hotel o crucero en el Nilo'
      ]
    },
    ar: {
      title: 'مطار أسوان الدولي (ASW) ↔ المدينة',
      pickup: 'مطار أسوان (ASW) / فندق أسوان',
      dropoff: 'فندق أسوان / مطار أسوان (ASW)',
      duration: '30 - 45 دقيقة',
      distance: '20 كم انتقال سريع للمطار',
      badge: 'توصيل مطار',
      description: 'استقبال وتوديع مطار أسوان بكل راحة مع لافتة باسمك داخل صالة الوصول.',
      highlights: [
        'استقبال مجاني بلافتة تحمل اسم العميل في الصالة',
        'متابعة حركة الطيران والانتظار في حالة تأخر الرحلة',
        'مساعدة في حمل الحقائب وسيارات مكيفة حديثة',
        'توصيل مباشر للفندق أو مرسى النايل كروز'
      ]
    }
  },

  // 7. Luxor Airport (LXR) ↔ City
  'luxor-airport': {
    en: {
      title: 'Luxor International Airport (LXR) ↔ City',
      pickup: 'Luxor Airport (LXR) / Luxor Hotel / Cruise',
      dropoff: 'Luxor Hotel / Cruise / Luxor Airport (LXR)',
      duration: '20 - 30 min',
      distance: '15 km airport link',
      badge: 'Airport Transfer',
      description: 'Skip the taxi haggling at Luxor Airport. Your personal Submarina Trips chauffeur awaits inside the arrival hall with your name on a signboard.',
      highlights: [
        'Complimentary "Meet & Greet" with personalized name sign',
        'Zero waiting time upon flight landing',
        'Air-conditioned clean modern car or HiAce van',
        'Fixed cash price with no airport surcharges'
      ]
    },
    zh: {
      title: '卢克索国际机场 (LXR) ↔ 市区',
      pickup: '卢克索机场 (LXR) / 卢克索酒店 / 游轮',
      dropoff: '卢克索酒店 / 游轮 / 卢克索机场 (LXR)',
      duration: '20 - 30 分钟',
      distance: '15 公里机场干线',
      badge: '机场接送',
      description: '告别卢克索机场外的讨价还价。Submarina Trips 专属司机会手持姓名牌在大厅等候，准时将您送达酒店。',
      highlights: [
        '免费专人举牌接机，姓名清晰可见',
        '航班落地即走，零等待时间',
        '干净整洁空调轿车或海狮客车',
        '固定透明美金价格，无任何隐藏加价'
      ]
    },
    fr: {
      title: 'Aéroport de Louxor (LXR) ↔ Ville',
      pickup: 'Aéroport de Louxor (LXR) / Hôtel / Bateau',
      dropoff: 'Hôtel Louxor / Bateau / Aéroport (LXR)',
      duration: '20 - 30 min',
      distance: '15 km trajet aéroport',
      badge: 'Transfert Aéroport',
      description: 'Évitez les négociations de taxi à l\'aéroport de Louxor. Votre chauffeur Submarina Trips vous attend dans le hall d\'arrivée.',
      highlights: [
        'Accueil personnalisé offert avec pancarte nominative',
        'Zéro attente dès la sortie des bagages',
        'Voiture moderne climatisée ou van HiAce spacieux',
        'Tarif fixe garanti sans supplément aéroportuaire'
      ]
    },
    de: {
      title: 'Flughafen Luxor (LXR) ↔ Stadt',
      pickup: 'Flughafen Luxor (LXR) / Hotel / Schiff',
      dropoff: 'Hotel Luxor / Schiff / Flughafen (LXR)',
      duration: '20 - 30 Min.',
      distance: '15 km Flughafenverbindung',
      badge: 'Flughafentransfer',
      description: 'Kein Feilschen mit Flughafentaxis: Ihr privater Chauffeur empfängt Sie mit Namensschild direkt im Ankunftsbereich.',
      highlights: [
        'Kostenloser Meet & Greet Service mit Namensschild',
        'Keine Wartezeiten nach der Landung',
        'Klimatisierte, saubere Neufahrzeuge oder HiAce Van',
        'Fester Barpreis in USD ohne versteckte Gebühren'
      ]
    },
    it: {
      title: 'Aeroporto di Luxor (LXR) ↔ Città',
      pickup: 'Aeroporto di Luxor (LXR) / Hotel / Nave',
      dropoff: 'Hotel Luxor / Nave / Aeroporto (LXR)',
      duration: '20 - 30 min',
      distance: '15 km collegamento rapido',
      badge: 'Transfer Aeroporto',
      description: 'Evita contrattazioni all\'aeroporto di Luxor. Il tuo autista privato ti aspetta all\'uscita con il cartello col tuo nome.',
      highlights: [
        'Accoglienza gratuita con cartello personalizzato',
        'Partenza immediata dopo il ritiro bagagli',
        'Auto con aria condizionata o minivan HiAce',
        'Tariffa fissa in USD senza costi a sorpresa'
      ]
    },
    es: {
      title: 'Aeropuerto de Lúxor (LXR) ↔ Ciudad',
      pickup: 'Aeropuerto de Lúxor (LXR) / Hotel / Crucero',
      dropoff: 'Hotel Lúxor / Crucero / Aeropuerto (LXR)',
      duration: '20 - 30 min',
      distance: '15 km enlace al aeropuerto',
      badge: 'Traslado Aeropuerto',
      description: 'Olvídese del regateo en el aeropuerto de Lúxor. Su chofer privado le espera en la terminal con su nombre visible.',
      highlights: [
        'Bienvenida gratuita con cartel a su nombre',
        'Sin esperas: directo a su vehículo a la salida',
        'Vehículo con aire acondicionado o furgoneta HiAce',
        'Tarifa fija en USD sin recargos imprevistos'
      ]
    },
    ar: {
      title: 'مطار الأقصر الدولي (LXR) ↔ المدينة',
      pickup: 'مطار الأقصر (LXR) / فندق الأقصر / كروز',
      dropoff: 'فندق الأقصر / كروز / مطار الأقصر (LXR)',
      duration: '20 - 30 دقيقة',
      distance: '15 كم وصلة المطار السريعة',
      badge: 'توصيل مطار',
      description: 'تجنب الفصال وسيارات الأجرة في مطار الأقصر. سائقك الخاص ينتظرك داخل صالة الوصول بلافتة تحمل اسمك.',
      highlights: [
        'خدمة استقبال مجانية بلافتة اسم داخل الصالة',
        'انطلاق فوري بمجرد استلام الحقائب',
        'سيارات مكيفة ونظيفة أو ميني باص هاي إيس',
        'سعر ثابت ومحدد بالدولار دون أي رسوم إضافية'
      ]
    }
  },

  // 8. Hurghada Airport (HRG) ↔ City
  'hurghada-airport': {
    en: {
      title: 'Hurghada International Airport (HRG) ↔ City',
      pickup: 'Hurghada Airport (HRG) / Resort',
      dropoff: 'Hurghada City / Resort / HRG Airport',
      duration: '20 - 35 min',
      distance: '18 km airport link',
      badge: 'Airport Transfer',
      description: 'Relaxed VIP airport transfer to your Hurghada, Sahl Hasheesh, or El Gouna resort with personal chauffeur greeting.',
      highlights: [
        'Complimentary "Meet & Greet" with personalized name sign',
        'Terminal greeting at arrival hall exit',
        'Direct hotel check-in drop-off',
        'Chilled water bottles and ice-cold AC'
      ]
    },
    zh: {
      title: '赫尔格达国际机场 (HRG) ↔ 市区/度假村',
      pickup: '赫尔格达机场 (HRG) / 度假村',
      dropoff: '赫尔格达市区 / 度假村 / HRG 机场',
      duration: '20 - 35 分钟',
      distance: '18 公里度假区专线',
      badge: '机场接送',
      description: '尊享接送机直达赫尔格达、萨尔哈希什或艾尔古纳度假村，司机手持姓名牌在到达大厅出口迎接。',
      highlights: [
        '免费专人姓名牌迎接服务',
        '出到达厅即见专属司机，省心无忧',
        '直达度假村大堂前台办理入住',
        '冰镇瓶装水与凉爽空调车内体验'
      ]
    },
    fr: {
      title: 'Aéroport d\'Hurghada (HRG) ↔ Ville / Resorts',
      pickup: 'Aéroport d\'Hurghada (HRG) / Hôtel',
      dropoff: 'Ville Hurghada / Resort / Aéroport (HRG)',
      duration: '20 - 35 min',
      distance: '18 km trajet aéroport',
      badge: 'Transfert Aéroport',
      description: 'Transfert aéroportuaire VIP vers votre hôtel à Hurghada, Sahl Hasheesh ou El Gouna avec accueil chaleureux.',
      highlights: [
        'Accueil "Meet & Greet" offert avec pancarte nominative',
        'Prise en charge directe à la sortie du terminal',
        'Dépôt devant la réception de votre complexe hôtelier',
        'Climatisation rafraîchissante et bouteilles d\'eau minérale'
      ]
    },
    de: {
      title: 'Flughafen Hurghada (HRG) ↔ Stadt & Resorts',
      pickup: 'Flughafen Hurghada (HRG) / Resort',
      dropoff: 'Hurghada Stadt / Resort / Flughafen HRG',
      duration: '20 - 35 Min.',
      distance: '18 km Schnellverbindung',
      badge: 'Flughafentransfer',
      description: 'Entspannter VIP-Flughafentransfer zu Ihrem Resort in Hurghada, Sahl Hasheesh oder El Gouna mit persönlichem Empfang.',
      highlights: [
        'Kostenloser Meet & Greet Service mit Namensschild',
        'Persönlicher Empfang direkt am Terminalausgang',
        'Direkter Transfer bis vor Ihre Hotel-Lobby',
        'Gekühltes Trinkwasser und angenehme Klimaanlage'
      ]
    },
    it: {
      title: 'Aeroporto di Hurghada (HRG) ↔ Città & Resort',
      pickup: 'Aeroporto di Hurghada (HRG) / Resort',
      dropoff: 'Città di Hurghada / Resort / Aeroporto HRG',
      duration: '20 - 35 min',
      distance: '18 km collegamento resort',
      badge: 'Transfer Aeroporto',
      description: 'Transfer VIP rilassante per il vostro resort a Hurghada, Sahl Hasheesh o El Gouna con accoglienza con cartello.',
      highlights: [
        'Accoglienza con cartello nominativo inclusa',
        'Incontro immediato all\'uscita della sala arrivi',
        'Arrivo direttamente davanti alla hall del resort',
        'Acqua minerale fresca e aria condizionata attiva'
      ]
    },
    es: {
      title: 'Aeropuerto de Hurghada (HRG) ↔ Ciudad & Resorts',
      pickup: 'Aeropuerto de Hurghada (HRG) / Resort',
      dropoff: 'Hurghada Ciudad / Resort / Aeropuerto HRG',
      duration: '20 - 35 min',
      distance: '18 km conexión a resorts',
      badge: 'Traslado Aeropuerto',
      description: 'Traslado VIP relajado a su resort en Hurghada, Sahl Hasheesh o El Gouna con chofer esperándole en la terminal.',
      highlights: [
        'Bienvenida gratuita con cartel a su nombre',
        'Recepción justo a la salida de llegadas',
        'Llegada directa para el check-in en su hotel',
        'Botellas de agua fresca y climatización confortable'
      ]
    },
    ar: {
      title: 'مطار الغردقة الدولي (HRG) ↔ المدينة والمنتجعات',
      pickup: 'مطار الغردقة (HRG) / المنتجع',
      dropoff: 'مدينة الغردقة / المنتجع / مطار الغردقة (HRG)',
      duration: '20 - 35 دقيقة',
      distance: '18 كم طريق المطار',
      badge: 'توصيل مطار',
      description: 'انتقال VIP مريح من مطار الغردقة إلى منتجعك في الغردقة أو سهل حشيش أو الجونة مع استقبال بالاسم.',
      highlights: [
        'خدمة استقبال مجانية بلافتة اسم عند بوابة الخروج',
        'سائق في انتظارك لحظة الخروج من الصالة',
        'توصيل حتى بهو الفندق لتسجيل الدخول بسهولة',
        'مياه معدنية باردة وتكييف سيارة منعش'
      ]
    }
  },

  // 9. Hurghada to Luxor Full-Day Excursion
  'hurghada-luxor-day-trip': {
    en: {
      title: 'Hurghada to Luxor Full-Day Excursion',
      pickup: 'Hurghada / El Gouna Hotel',
      dropoff: 'Hurghada / El Gouna Hotel (Round-Trip)',
      duration: 'Full Day (14 - 16 hrs total)',
      distance: 'Round-trip 620 km all-inclusive private day tour',
      badge: 'Best Seller · Over-Day Tour',
      description: 'The ultimate day excursion from the Red Sea to Luxor. Travel in a private air-conditioned Sedan to explore Egypt’s grandest monuments and return the same evening.',
      highlights: [
        'Vehicle Included: Private Sedan Car',
        'All-inclusive private transfer for the full day',
        'Karnak Temple & Luxor Temple visits',
        'Valley of the Kings, Medinet Habu & Colossi of Memnon',
        'Personal chauffeur waits while you tour at your own pace'
      ],
      landmarks: [
        'Karnak Temple',
        'Valley of the Kings',
        'Medinet Habu (Temple of Ramesses III)',
        'Luxor Temple',
        'Colossi of Memnon'
      ]
    },
    zh: {
      title: '赫尔格达至卢克索一日全景游',
      pickup: '赫尔格达 / 艾尔古纳 酒店大堂',
      dropoff: '赫尔格达 / 艾尔古纳 酒店大堂（往返全包）',
      duration: '全天（往返共 14 - 16 小时）',
      distance: '往返 620 公里全包专属一日游',
      badge: '畅销王牌 · 一日经典',
      description: '红海往返卢克索顶级一日游。搭乘私人专属空调轿车探访古埃及最壮丽的神庙遗迹，当晚舒适返回红海度假村。',
      highlights: [
        '包含车辆：专属私家舒适轿车全程陪同',
        '全日制专属包车，费用全包无隐形消费',
        '卡纳克神庙与卢克索神庙深度游览',
        '帝王谷、哈布城（拉美西斯三世神庙）及门农巨像',
        '专职司机在每个景区耐心等候，行程节奏完全由您掌控'
      ],
      landmarks: [
        '卡纳克神庙 (Karnak)',
        '帝王谷 (Valley of the Kings)',
        '哈布城拉美西斯三世神庙 (Medinet Habu)',
        '卢克索神庙 (Luxor Temple)',
        '门农巨像 (Colossi of Memnon)'
      ]
    },
    fr: {
      title: 'Excursion d\'une journée de Hurghada à Louxor',
      pickup: 'Hôtel Hurghada / El Gouna',
      dropoff: 'Hôtel Hurghada / El Gouna (Aller-Retour)',
      duration: 'Journée complète (14 - 16 h au total)',
      distance: 'Aller-retour 620 km excursion privée tout compris',
      badge: 'Best-Seller · Circuit d\'une journée',
      description: 'L\'excursion incontournable de la mer Rouge à Louxor en berline privée climatisée pour admirer les trésors des pharaons.',
      highlights: [
        'Véhicule inclus : Berline privée avec chauffeur dédié',
        'Transfert privé tout compris pour la journée',
        'Visites des temples de Karnak et de Louxor',
        'Vallée des Rois, Médinet Habou et Colosses de Memnon',
        'Le chauffeur vous attend patiemment à chaque monument'
      ],
      landmarks: [
        'Temple de Karnak',
        'Vallée des Rois',
        'Médinet Habou (Temple de Ramsès III)',
        'Temple de Louxor',
        'Colosses de Memnon'
      ]
    },
    de: {
      title: 'Tagesausflug von Hurghada nach Luxor',
      pickup: 'Hotel in Hurghada / El Gouna',
      dropoff: 'Hotel in Hurghada / El Gouna (Hin & Rück)',
      duration: 'Ganztägig (14 - 16 Std. insgesamt)',
      distance: '620 km Hin- und Rückfahrt privater Tagesausflug',
      badge: 'Bestseller · Ganztagestour',
      description: 'Der ultimative Tagesausflug vom Roten Meer nach Luxor. Reisen Sie in einer privaten klimatisierten Limousine zu Ägyptens berühmtesten Monumenten.',
      highlights: [
        'Fahrzeug inklusive: Privater PKW / Limousine',
        'All-Inclusive privater Chauffeurservice für den ganzen Tag',
        'Besichtigung von Karnak- und Luxor-Tempel',
        'Tal der Könige, Medinet Habu und Memnonkolosse',
        'Chauffeur wartet entspannt an jedem Tempel auf Sie'
      ],
      landmarks: [
        'Karnak-Tempel',
        'Tal der Könige',
        'Medinet Habu (Ramses III Tempel)',
        'Luxor-Tempel',
        'Kolosse von Memnon'
      ]
    },
    it: {
      title: 'Escursione di un giorno da Hurghada a Luxor',
      pickup: 'Hotel Hurghada / El Gouna',
      dropoff: 'Hotel Hurghada / El Gouna (Andata e Ritorno)',
      duration: 'Giornata intera (14 - 16 ore in totale)',
      distance: '620 km andata e ritorno tour privato all-inclusive',
      badge: 'Più Venduto · Tour in Giornata',
      description: 'La migliore escursione dal Mar Rosso a Luxor. Viaggia in berlina privata con aria condizionata tra i più grandi templi d\'Egitto.',
      highlights: [
        'Veicolo incluso: Berlina privata con autista dedicato',
        'Tour privato all-inclusive per l\'intera giornata',
        'Visita al Tempio di Karnak e al Tempio di Luxor',
        'Valle dei Re, Medinet Habu e Colossi di Memnone',
        'L\'autista attende con calma mentre visitate i siti archeologici'
      ],
      landmarks: [
        'Tempio di Karnak',
        'Valle dei Re',
        'Medinet Habu (Tempio di Ramses III)',
        'Tempio di Luxor',
        'Colossi di Memnone'
      ]
    },
    es: {
      title: 'Excursión de un día de Hurghada a Lúxor',
      pickup: 'Hotel en Hurghada / El Gouna',
      dropoff: 'Hotel en Hurghada / El Gouna (Ida y Vuelta)',
      duration: 'Día completo (14 - 16 hrs en total)',
      distance: '620 km ida y vuelta tour privado todo incluido',
      badge: 'Más Vendido · Tour de un Día',
      description: 'La excursión estrella desde el Mar Rojo hasta Lúxor en un coche privado con aire acondicionado para visitar los grandes templos.',
      highlights: [
        'Vehículo incluido: Sedán privado con conductor personal',
        'Traslado privado todo incluido durante todo el día',
        'Visitas al Templo de Karnak y Templo de Lúxor',
        'Valle de los Reyes, Medinet Habu y Colosos de Memnón',
        'El chofer espera pacientemente en cada monumento a su ritmo'
      ],
      landmarks: [
        'Templo de Karnak',
        'Valle de los Reyes',
        'Medinet Habu (Templo de Ramsés III)',
        'Templo de Lúxor',
        'Colosos de Memnón'
      ]
    },
    ar: {
      title: 'رحلة اليوم الواحد من الغردقة إلى الأقصر',
      pickup: 'فندق الغردقة / الجونة',
      dropoff: 'فندق الغردقة / الجونة (ذهاب وعودة)',
      duration: 'يوم كامل (14 - 16 ساعة إجمالاً)',
      distance: '620 كم ذهاب وعودة جولة خاصة شاملة',
      badge: 'الأكثر مبيعاً · رحلة أوفر داي',
      description: 'أروع رحلة يوم واحد من البحر الأحمر إلى معالم الأقصر الخالدة بسيارة سيدان مكيفة مع العودة في نفس المساء.',
      highlights: [
        'السيارة مشمولة: سيارة سيدان خاصة مكيفة طوال اليوم',
        'نقل خاص شامل بالكامل لليوم بأكمله',
        'زيارة معبد الكرنك ومعبد الأقصر',
        'وادي الملوك، معبد مدينة هابو وتمثالي ممنون',
        'السائق ينتظرك بكل هدوء في كل معلم لراحتك التامة'
      ],
      landmarks: [
        'معبد الكرنك',
        'وادي الملوك',
        'معبد مدينة هابو (رمسيس الثالث)',
        'معبد الأقصر',
        'تمثالا ممنون'
      ]
    }
  },

  // 10. Luxor Over-Day Tour
  'luxor-over-day-tour': {
    en: {
      title: 'Luxor Over-Day Tour',
      pickup: 'Luxor Hotel / Nile Cruise',
      dropoff: 'Luxor Hotel / Nile Cruise',
      duration: 'Full Day (6 - 8 hrs)',
      distance: 'Full sightseeing circuit across East & West Banks',
      badge: 'Classic Sightseeing',
      description: 'Comprehensive full-day private sightseeing tour inside Luxor with your dedicated vehicle and chauffeur waiting at every site.',
      highlights: [
        'Full-day private chauffeured car at your disposal',
        'East & West Bank monuments on your schedule',
        'Zero rush, no commercial tour group pressure',
        'Cold bottled water and phone charging inside vehicle'
      ]
    },
    zh: {
      title: '卢克索一日经典深度游',
      pickup: '卢克索酒店 / 尼罗河游轮',
      dropoff: '卢克索酒店 / 尼罗河游轮',
      duration: '全天（6 - 8 小时）',
      distance: '东西两岸全景环线游览',
      badge: '经典古迹巡礼',
      description: '全天卢克索私家包车观光，专属司机在各个东岸西岸景点外全程等候，享受尊贵无催促的古都漫步。',
      highlights: [
        '全日私家专车与持证司机全天候专属服务',
        '东西两岸著名古迹随心安排，完全按个人偏好',
        '不拼团、不进购物店、告别旅游大巴团催赶',
        '车内提供冰镇纯净水及手机充电支持'
      ]
    },
    fr: {
      title: 'Visite d\'une journée de Louxor',
      pickup: 'Hôtel Louxor / Bateau de croisière',
      dropoff: 'Hôtel Louxor / Bateau de croisière',
      duration: 'Journée complète (6 - 8 h)',
      distance: 'Circuit complet rives Est et Ouest',
      badge: 'Visite Classique',
      description: 'Journée de visite privée complète à Louxor avec voiture dédiée et chauffeur vous attendant à chaque monument.',
      highlights: [
        'Voiture privée avec chauffeur à disposition pour la journée',
        'Monuments des rives Est et Ouest selon votre rythme',
        'Aucune pression de groupe touristique ni de boutique',
        'Eau fraîche en bouteille et chargeurs à bord'
      ]
    },
    de: {
      title: 'Luxor Ganztagestour',
      pickup: 'Hotel / Nilkreuzfahrtschiff in Luxor',
      dropoff: 'Hotel / Nilkreuzfahrtschiff in Luxor',
      duration: 'Ganztägig (6 - 8 Std.)',
      distance: 'Komplette Besichtigung von Ost- und Westbank',
      badge: 'Klassische Besichtigung',
      description: 'Umfassende ganztägige private Besichtigungstour in Luxor mit eigenem Fahrzeug und Chauffeur an jedem Standort.',
      highlights: [
        'Privates Chauffeurfahrzeug für den ganzen Tag verfügbar',
        'Ost- und Westbank-Sehenswürdigkeiten in Ihrem eigenen Tempo',
        'Kein Zeitdruck und keine Touristenfallen oder Basarstopps',
        'Kaltes Flaschenwasser und Handy-Lademöglichkeit an Bord'
      ]
    },
    it: {
      title: 'Tour di un giorno a Luxor',
      pickup: 'Hotel / Nave da crociera a Luxor',
      dropoff: 'Hotel / Nave da crociera a Luxor',
      duration: 'Giornata intera (6 - 8 ore)',
      distance: 'Circuito completo riva Est e Ovest',
      badge: 'Visita Classica',
      description: 'Tour privato di un\'intera giornata a Luxor con auto e autista a completa disposizione ad ogni monumento.',
      highlights: [
        'Auto privata con autista a disposizione tutto il giorno',
        'Monumenti della riva Est e Ovest secondo i tuoi orari',
        'Nessuna fretta né tour commerciali di gruppo',
        'Acqua minerale fresca e ricarica smartphone a bordo'
      ]
    },
    es: {
      title: 'Tour de un día en Lúxor',
      pickup: 'Hotel / Crucero en Lúxor',
      dropoff: 'Hotel / Crucero en Lúxor',
      duration: 'Día completo (6 - 8 hrs)',
      distance: 'Circuito completo por la orilla Este y Oeste',
      badge: 'Monumento Clásico',
      description: 'Tour privado de día completo en Lúxor con su propio vehículo y conductor esperando pacientemente en cada templo.',
      highlights: [
        'Coche privado con conductor a su total disposición todo el día',
        'Monumentos de ambas orillas a su propio ritmo',
        'Sin prisas y sin paradas comerciales obligatorias',
        'Agua fría embotellada y carga de móvil en el coche'
      ]
    },
    ar: {
      title: 'جولة سياحية يوم كامل داخل الأقصر',
      pickup: 'فندق الأقصر / نايل كروز',
      dropoff: 'فندق الأقصر / نايل كروز',
      duration: 'يوم كامل (6 - 8 ساعات)',
      distance: 'جولة كاملة للبرين الشرقي والغربي',
      badge: 'معالم كلاسيكية',
      description: 'جولة سياحية خاصة وشاملة ليوم كامل داخل الأقصر مع سيارة وسائق خاص في خدمتك بجميع المعالم.',
      landmarks: [
        'وادي الملوك ومعبد حتشبسوت',
        'معبد الكرنك ومعبد الأقصر',
        'تمثالا ممنون ومعبد مدينة هابو'
      ],
      highlights: [
        'سيارة خاصة وسائق طوال اليوم تحت تصرفك',
        'زيارة معالم البر الشرقي والغربي حسب جدولك الخاص',
        'لا استعجال ولا ضغوط للأفواج السياحية أو البازارات',
        'مياه معدنية مثلجة وشحن للهواتف داخل السيارة'
      ]
    }
  },

  // 11. Aswan Over-Day Tour
  'aswan-over-day-tour': {
    en: {
      title: 'Aswan Over-Day Tour',
      pickup: 'Aswan Hotel / Nile Cruise',
      dropoff: 'Aswan Hotel / Nile Cruise',
      duration: 'Full Day (6 - 7 hrs)',
      distance: 'City & landmark tour',
      badge: 'Nile Wonder',
      description: 'Full-day private sightseeing tour inside Aswan: explore Philae Temple of Isis, the High Dam, Unfinished Obelisk, and scenic Nile corniche.',
      highlights: [
        'Private car and professional local driver all day',
        'Visits to Philae Island dock, High Dam & Obelisk',
        'Relaxed pace tailored to your preferences',
        'Pay cash on drop-off in USD'
      ]
    },
    zh: {
      title: '阿斯旺一日全景游',
      pickup: '阿斯旺酒店 / 尼罗河游轮',
      dropoff: '阿斯旺酒店 / 尼罗河游轮',
      duration: '全天（6 - 7 小时）',
      distance: '阿斯旺城市与标志古迹游览',
      badge: '尼罗河明珠',
      description: '阿斯旺全日私家观光包车：参观美丽的菲莱伊西斯神庙水上码头、阿斯旺高坝、未完成方尖碑及迷人尼罗河滨海大道。',
      highlights: [
        '私家轿车与当地资深老司机全天陪同',
        '打卡菲莱岛码头、阿斯旺高坝与未完成方尖碑',
        '行程舒缓适意，完全按个人喜好掌控停留时间',
        '行程结束直接支付美金现金，无需押金'
      ]
    },
    fr: {
      title: 'Visite d\'une journée d\'Assouan',
      pickup: 'Hôtel Assouan / Croisière sur le Nil',
      dropoff: 'Hôtel Assouan / Croisière sur le Nil',
      duration: 'Journée complète (6 - 7 h)',
      distance: 'Visite de la ville et des sites phares',
      badge: 'Merveille du Nil',
      description: 'Visite privée d\'une journée à Assouan : temple de Philae, haut barrage, obélisque inachevé et corniche du Nil.',
      highlights: [
        'Voiture privée et chauffeur local dédié toute la journée',
        'Arrêts à l\'embarcadère de Philae, au Haut Barrage et à l\'Obélisque',
        'Rythme personnalisé selon vos souhaits',
        'Paiement en espèces en USD à la dépose'
      ]
    },
    de: {
      title: 'Assuan Ganztagestour',
      pickup: 'Hotel / Kreuzfahrtschiff in Assuan',
      dropoff: 'Hotel / Kreuzfahrtschiff in Assuan',
      duration: 'Ganztägig (6 - 7 Std.)',
      distance: 'Stadtrundfahrt und Monumente',
      badge: 'Nil-Wunder',
      description: 'Ganztägige private Besichtigungstour in Assuan: Philae-Tempel, Hochstaudamm, unvollendeter Obelisk und Nil-Corniche.',
      highlights: [
        'Privates Fahrzeug und ortskundiger Fahrer den ganzen Tag',
        'Besuche der Insel Philae, des Staudamms und des Obelisken',
        'Entspanntes Tempo ganz nach Ihren Wünschen',
        'Zahlung bar in USD bei Ankunft'
      ]
    },
    it: {
      title: 'Tour di un giorno ad Assuan',
      pickup: 'Hotel / Nave da crociera ad Assuan',
      dropoff: 'Hotel / Nave da crociera ad Assuan',
      duration: 'Giornata intera (6 - 7 ore)',
      distance: 'Tour della città e delle attrazioni principali',
      badge: 'Meraviglia del Nilo',
      description: 'Visita privata di un\'intera giornata ad Assuan: Tempio di File, Alta Diga, Obelisco Incompiuto e lungonilo.',
      highlights: [
        'Auto privata e autista esperto per tutto il giorno',
        'Soste al molo per l\'isola di File, Alta Diga e Obelisco',
        'Ritmo rilassato su misura per voi',
        'Pagamento in contanti in USD all\'arrivo'
      ]
    },
    es: {
      title: 'Tour de un día en Asuán',
      pickup: 'Hotel / Crucero en Asuán',
      dropoff: 'Hotel / Crucero en Asuán',
      duration: 'Día completo (6 - 7 hrs)',
      distance: 'Tour por la ciudad y monumentos',
      badge: 'Maravilla del Nilo',
      description: 'Visita privada de día completo en Asuán: Templo de File, la Gran Presa, el Obelisco Inacabado y el paseo del Nilo.',
      highlights: [
        'Coche privado y chofer profesional todo el día',
        'Visitas al embarcadero de File, Gran Presa y Obelisco',
        'Ritmo pausado y personalizado a su gusto',
        'Pago en efectivo en USD al finalizar el recorrido'
      ]
    },
    ar: {
      title: 'جولة سياحية يوم كامل داخل أسوان',
      pickup: 'فندق أسوان / نايل كروز',
      dropoff: 'فندق أسوان / نايل كروز',
      duration: 'يوم كامل (6 - 7 ساعات)',
      distance: 'جولة معالم المدينة',
      badge: 'سحر النيل',
      description: 'جولة سياحية خاصة ليوم كامل بأسوان: معبد فيلة، السد العالي، المسلة الناقصة وكورنيش النيل الساحر.',
      landmarks: [
        'معبد فيلة (جزيرة إيزيس)',
        'السد العالي وبحيرة ناصر',
        'المسلة الناقصة وكورنيش النيل'
      ],
      highlights: [
        'سيارة خاصة وسائق محلي محترف طوال اليوم',
        'زيارة مرسى جزيرة فيلة، السد العالي والمسلة',
        'مرونة وهدوء تام حسب رغبة الضيوف',
        'دفع كاش بالدولار عند نهاية الجولة'
      ]
    }
  },

  // 12. Luxor to Aswan Sightseeing Transfer (Temple Route)
  'luxor-aswan-temple-route': {
    en: {
      title: 'Luxor to Aswan Sightseeing Transfer (Temple Route)',
      pickup: 'Luxor Hotel / Nile Cruise',
      dropoff: 'Aswan Hotel / Nile Cruise',
      duration: 'Full Day (~7 - 8 hrs)',
      distance: '240 km overland with temple stops',
      badge: 'Temple Route',
      description: 'The premier sightseeing overland journey between Luxor and Aswan with dedicated stops to explore ancient wonders along the way.',
      highlights: [
        'Temple stops: Esna Temple, Edfu Temple & Kom Ombo Temple',
        'Driver waits patiently while you explore the temples',
        'Luggage safely guarded in vehicle during visits',
        'Direct hotel or cruise drop-off in Aswan'
      ],
      landmarks: [
        'Esna Temple',
        'Edfu Temple (Horus)',
        'Kom Ombo Temple (Sobek & Haroeris)'
      ]
    },
    zh: {
      title: '卢克索至阿斯旺神庙游览陆路专车（神庙巡礼线）',
      pickup: '卢克索酒店 / 尼罗河游轮',
      dropoff: '阿斯旺酒店 / 尼罗河游轮',
      duration: '全天（约 7 - 8 小时）',
      distance: '240 公里陆路神庙深度巡游',
      badge: '经典神庙巡礼线',
      description: '卢克索前往阿斯旺首选陆路专车，沿途专程停留参观伊斯纳神庙、埃德富神庙与康翁波双神庙。',
      highlights: [
        '沿途神庙打卡：伊斯纳神庙、荷鲁斯埃德富神庙、双神庙康翁波',
        '游览期间司机在车旁耐心等待，绝不催赶',
        '大件行李妥善锁在车内后备厢，安全无忧',
        '直达阿斯旺酒店大堂或尼罗河游轮登船点'
      ],
      landmarks: [
        '伊斯纳神庙 (Esna)',
        '埃德富荷鲁斯神庙 (Edfu)',
        '康翁波双神庙 (Kom Ombo)'
      ]
    },
    fr: {
      title: 'Transfert Louxor à Assouan avec visites des Temples',
      pickup: 'Hôtel Louxor / Bateau de croisière',
      dropoff: 'Hôtel Assouan / Bateau de croisière',
      duration: 'Journée complète (~7 - 8 h)',
      distance: '240 km par la route avec arrêts temples',
      badge: 'Route des Temples',
      description: 'Le voyage terrestre incontournable entre Louxor et Assouan avec arrêts aux temples d\'Esna, Edfou et Kom Ombo.',
      highlights: [
        'Arrêts aux temples : Esna, Edfou et Kom Ombo',
        'Le chauffeur attend pendant vos visites archéologiques',
        'Bagages gardés en sécurité dans le coffre du véhicule',
        'Dépose directe à votre hôtel ou bateau à Assouan'
      ],
      landmarks: [
        'Temple d\'Esna',
        'Temple d\'Edfou (Horus)',
        'Temple de Kom Ombo (Sobek & Haroëris)'
      ]
    },
    de: {
      title: 'Luxor nach Assuan Besichtigungstransfer (Tempel-Route)',
      pickup: 'Hotel / Schiff in Luxor',
      dropoff: 'Hotel / Schiff in Assuan',
      duration: 'Ganztägig (~7 - 8 Std.)',
      distance: '240 km Überlandfahrt mit Tempelstopps',
      badge: 'Tempel-Route',
      description: 'Die perfekte Überlandreise zwischen Luxor und Assuan mit Stopps zur Erkundung der Tempel von Esna, Edfu und Kom Ombo.',
      highlights: [
        'Tempelstopps: Tempel von Esna, Edfu und Kom Ombo',
        'Chauffeur wartet geduldig während Ihrer Besichtigung',
        'Ihr Gepäck bleibt während der Tempelbesuche sicher im Wagen',
        'Direkte Ankunft an Ihrem Hotel oder Kreuzfahrtschiff in Assuan'
      ],
      landmarks: [
        'Tempel von Esna',
        'Horus-Tempel von Edfu',
        'Doppeltempel von Kom Ombo'
      ]
    },
    it: {
      title: 'Transfer panoramico da Luxor ad Assuan (Via dei Templi)',
      pickup: 'Hotel / Nave a Luxor',
      dropoff: 'Hotel / Nave ad Assuan',
      duration: 'Giornata intera (~7 - 8 ore)',
      distance: '240 km via terra con soste ai templi',
      badge: 'Via dei Templi',
      description: 'Il miglior trasferimento via terra tra Luxor e Assuan con soste dedicate ai magnifici templi di Esna, Edfu e Kom Ombo.',
      highlights: [
        'Soste ai templi di Esna, Edfu e Kom Ombo',
        'L\'autista attende con pazienza durante ogni visita',
        'Bagagli custoditi al sicuro nel bagagliaio del veicolo',
        'Dépôt diretto al vostro hotel o nave ad Assuan'
      ],
      landmarks: [
        'Tempio di Esna',
        'Tempio di Edfu (Horus)',
        'Tempio di Kom Ombo (Sobek e Haroeris)'
      ]
    },
    es: {
      title: 'Traslado turístico de Lúxor a Asuán (Ruta de los Templos)',
      pickup: 'Hotel / Crucero en Lúxor',
      dropoff: 'Hotel / Crucero en Asuán',
      duration: 'Día completo (~7 - 8 hrs)',
      distance: '240 km por carretera con paradas en templos',
      badge: 'Ruta de los Templos',
      description: 'El viaje por carretera ideal entre Lúxor y Asuán con paradas para descubrir los templos de Esna, Edfu y Kom Ombo.',
      highlights: [
        'Paradas en los templos de Esna, Edfu y Kom Ombo',
        'El conductor le espera pacientemente durante sus visitas',
        'Equipaje custodiado con total seguridad en el maletero',
        'Llegada directa a su hotel o crucero en Asuán'
      ],
      landmarks: [
        'Templo de Esna',
        'Templo de Edfu (Horus)',
        'Templo de Kom Ombo (Sobek y Haroeris)'
      ]
    },
    ar: {
      title: 'رحلة انتقال وسياحة من الأقصر لأسوان (طريق المعابد)',
      pickup: 'فندق الأقصر / نايل كروز',
      dropoff: 'فندق أسوان / نايل كروز',
      duration: 'يوم كامل (~7 - 8 ساعات)',
      distance: '240 كم بالسيارة مع زيارة المعابد',
      badge: 'طريق المعابد',
      description: 'الرحلة البرية الأجمل بين الأقصر وأسوان مع التوقف لزيارة معابد إسنا وإدفو وكوم أمبو.',
      highlights: [
        'توقف في معبد إسنا، معبد إدفو ومعبد كوم أمبو',
        'السائق ينتظرك بكل صبر وراحة أثناء زيارة كل معبد',
        'حقائبك وأمتعتك بأمان تام داخل السيارة أثناء الزيارات',
        'توصيل مباشر حتى باب الفندق أو الكروز في أسوان'
      ],
      landmarks: [
        'معبد إسنا',
        'معبد إدفو (حورس)',
        'معبد كوم أمبو (سوبك وحورس الكبير)'
      ]
    }
  },

  // 13. Luxor Sunrise Hot Air Balloon Experience
  'luxor-hot-air-balloon': {
    en: {
      title: 'Luxor Sunrise Hot Air Balloon Experience',
      pickup: 'Any Luxor Hotel or Nile Cruise (Dawn)',
      dropoff: 'Any Luxor Hotel or Nile Cruise',
      duration: '3 hrs (Flight 45-60 min)',
      distance: 'Sunrise flight over Luxor West Bank',
      badge: 'Top Experience / Per Person',
      description: 'Magical sunrise hot air balloon flight drifting peacefully over Luxor’s West Bank, Valley of the Kings, and the Nile.',
      highlights: [
        '$70 per person (Round-trip hotel transfer included)',
        'Pre-flight tea, coffee & morning refreshments',
        'Sunrise flight with panoramic views of ancient temples',
        'Certified flight captain & flight certificate'
      ]
    },
    zh: {
      title: '卢克索日出热气球梦幻飞行体验',
      pickup: '卢克索任意酒店或游轮大堂（清晨拂晓）',
      dropoff: '卢克索任意酒店或游轮大堂（往返接送）',
      duration: '3 小时（空中飞行 45-60 分钟）',
      distance: '西岸与帝王谷上空日出飞行',
      badge: '顶级体验 · 每人特惠',
      description: '伴随第一缕晨光，乘坐热气球静谧翱翔于卢克索西岸、帝王谷及尼罗河波光之上，俯瞰千年古迹。',
      highlights: [
        '每人 70 美元（已含酒店/游轮往返专车接送）',
        '起飞前提供热红茶、咖啡及晨间小点心',
        '壮丽日出时分高空俯瞰古埃及宏伟神庙群',
        '专业民航认证热气球飞行机长及飞行荣誉证书'
      ]
    },
    fr: {
      title: 'Vol en Montgolfière au Lever du Soleil à Louxor',
      pickup: 'Tout hôtel ou bateau à Louxor (Aube)',
      dropoff: 'Tout hôtel ou bateau à Louxor',
      duration: '3 h (Vol 45-60 min)',
      distance: 'Vol au lever du soleil au-dessus de la rive Ouest',
      badge: 'Top Expérience / Par Personne',
      description: 'Vol féerique en montgolfière au lever du soleil flottant doucement au-dessus de la Vallée des Rois et du Nil.',
      highlights: [
        '70 $ par personne (Transfert aller-retour hôtel inclus)',
        'Thé, café et collations matinales avant le vol',
        'Vue panoramique inoubliable sur les temples antiques au lever du soleil',
        'Pilote certifié et certificat de vol commémoratif'
      ]
    },
    de: {
      title: 'Heißluftballonfahrt zum Sonnenaufgang in Luxor',
      pickup: 'Jedes Hotel oder Nilkreuzfahrtschiff in Luxor (Morgendämmerung)',
      dropoff: 'Jedes Hotel oder Nilkreuzfahrtschiff in Luxor',
      duration: '3 Std. (Flugzeit 45-60 Min.)',
      distance: 'Sonnenaufgangsflug über der Westbank von Luxor',
      badge: 'Top-Erlebnis / Pro Person',
      description: 'Magische Heißluftballonfahrt zum Sonnenaufgang mit sanftem Flug über das Tal der Könige, die Westbank und den Nil.',
      highlights: [
        '70 $ pro Person (inklusive Hin- und Rücktransfer vom Hotel)',
        'Tee, Kaffee und Erfrischungen vor dem Abheben',
        'Sonnenaufgangsflug mit Panoramablick auf die alten Pharaonentempel',
        'Zertifizierter Flugkapitän & persönliches Flugzertifikat'
      ]
    },
    it: {
      title: 'Esperienza in Mongolfiera all\'Alba a Luxor',
      pickup: 'Qualsiasi hotel o nave da crociera a Luxor (All\'alba)',
      dropoff: 'Qualsiasi hotel o nave da crociera a Luxor',
      duration: '3 ore (Volo 45-60 min)',
      distance: 'Volo all\'alba sulla riva Ovest di Luxor',
      badge: 'Top Esperienza / A Persona',
      description: 'Magico volo in mongolfiera all\'alba che sorvola dolcemente la Valle dei Re, i templi della riva Ovest e il Nilo.',
      highlights: [
        '70 $ a persona (Transfer andata e ritorno dall\'hotel incluso)',
        'Tè, caffè e rinfresco mattutino prima del decollo',
        'Panorami mozzafiato sui templi antichi illuminati dal sole nascente',
        'Pilota esperto certificato e attestato di volo'
      ]
    },
    es: {
      title: 'Paseo en Globo Aerostático al Amanecer en Lúxor',
      pickup: 'Cualquier hotel o crucero en Lúxor (Al amanecer)',
      dropoff: 'Cualquier hotel o crucero en Lúxor',
      duration: '3 hrs (Vuelo de 45-60 min)',
      distance: 'Vuelo al amanecer sobre la orilla Oeste de Lúxor',
      badge: 'Mejor Experiencia / Por Persona',
      description: 'Mágico vuelo en globo aerostático al amanecer sobrevolando plácidamente el Valle de los Reyes y el Nilo.',
      highlights: [
        '70 $ por persona (Traslado ida y vuelta al hotel incluido)',
        'Té, café y refrigerio matinal antes del despegue',
        'Vistas panorámicas inolvidables de los templos al salir el sol',
        'Piloto certificado y certificado de vuelo de recuerdo'
      ]
    },
    ar: {
      title: 'تجربة منطاد الهواء الساخن (البالون الطائر) عند الشروق بالأقصر',
      pickup: 'أي فندق أو نايل كروز بالأقصر (وقت الفجر)',
      dropoff: 'أي فندق أو نايل كروز بالأقصر',
      duration: '3 ساعات (مدة الطيران 45-60 دقيقة)',
      distance: 'تحليق وقت شروق الشمس فوق البر الغربي',
      badge: 'التجربة الأروع',
      description: 'تجربة ساحرة لركوب البالون الطائر مع شروق الشمس والتحليق الهادئ فوق وادي الملوك ومعابد البر الغربي ونهر النيل.',
      landmarks: [
        'وادي الملوك (إطلالة جوية بانورامية)',
        'معبد حتشبسوت وجبال البر الغربي',
        'نهر النيل وطيبة القديمة عند الشروق'
      ],
      highlights: [
        '70 دولار للفرد (شامل الانتقال ذهاب وعودة من الفندق)',
        'شاي وقهوة وضيافة صباحية قبل الإقلاع',
        'إطلالات بانورامية خيالية على المعابد الأثرية لحظة الشروق',
        'طيار كابتن معتمد دولياً وشهادة طيران تذكارية'
      ]
    }
  }
}

/**
 * Returns localized trip data for a given trip ID and language.
 * Falls back to English if the specific translation is missing.
 */
export function getLocalizedTrip(baseTrip: TripCard, lang: Language): TripCard {
  // 1. Check dynamic translations saved in database for custom routes
  const dynTranslations = (baseTrip as any).translations
  if (dynTranslations && dynTranslations[lang]) {
    const loc = dynTranslations[lang]
    return {
      ...baseTrip,
      title: loc.title || baseTrip.title,
      pickup: loc.pickup || baseTrip.pickup,
      dropoff: loc.dropoff || baseTrip.dropoff,
      duration: loc.duration || baseTrip.duration,
      distance: loc.distance || baseTrip.distance,
      badge: loc.badge || baseTrip.badge,
      description: loc.description || baseTrip.description,
      highlights: loc.highlights || baseTrip.highlights,
      landmarks: loc.landmarks || baseTrip.landmarks,
    }
  }

  // 2. Check static hand-crafted translations
  const tripMap = TRIP_TRANSLATIONS[baseTrip.id]
  if (!tripMap) return baseTrip

  const loc = tripMap[lang] || tripMap.en
  if (!loc) return baseTrip

  return {
    ...baseTrip,
    title: loc.title || baseTrip.title,
    pickup: loc.pickup || baseTrip.pickup,
    dropoff: loc.dropoff || baseTrip.dropoff,
    duration: loc.duration || baseTrip.duration,
    distance: loc.distance || baseTrip.distance,
    badge: loc.badge || baseTrip.badge,
    description: loc.description || baseTrip.description,
    highlights: loc.highlights || baseTrip.highlights,
    landmarks: loc.landmarks || baseTrip.landmarks
  }
}
