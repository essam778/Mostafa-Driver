import { Language } from '../context/I18nContext'
import { LocalizedTripData } from '../data/tripTranslations'

const CITY_TRANSLATIONS: Record<string, Record<Language, string>> = {
  luxor: {
    en: 'Luxor',
    ar: 'الأقصر',
    de: 'Luxor',
    fr: 'Louxor',
    it: 'Luxor',
    es: 'Lúxor',
    zh: '卢克索',
  },
  aswan: {
    en: 'Aswan',
    ar: 'أسوان',
    de: 'Assuan',
    fr: 'Assouan',
    it: 'Aswan',
    es: 'Asuán',
    zh: '阿斯旺',
  },
  hurghada: {
    en: 'Hurghada',
    ar: 'الغردقة',
    de: 'Hurghada',
    fr: 'Hurghada',
    it: 'Hurghada',
    es: 'Hurghada',
    zh: '赫尔格达',
  },
  cairo: {
    en: 'Cairo',
    ar: 'القاهرة',
    de: 'Kairo',
    fr: 'Le Caire',
    it: 'Il Cairo',
    es: 'El Cairo',
    zh: '开罗',
  },
  giza: {
    en: 'Giza',
    ar: 'الجيزة',
    de: 'Gizeh',
    fr: 'Gizeh',
    it: 'Giza',
    es: 'Guiza',
    zh: '吉萨',
  },
  'marsa alam': {
    en: 'Marsa Alam',
    ar: 'مرسى علم',
    de: 'Marsa Alam',
    fr: 'Marsa Alam',
    it: 'Marsa Alam',
    es: 'Marsa Alam',
    zh: '马萨阿拉姆',
  },
  alexandria: {
    en: 'Alexandria',
    ar: 'الإسكندرية',
    de: 'Alexandria',
    fr: 'Alexandrie',
    it: 'Alessandria',
    es: 'Alejandría',
    zh: '亚历山大',
  },
  'el gouna': {
    en: 'El Gouna',
    ar: 'الجونة',
    de: 'El Gouna',
    fr: 'El Gouna',
    it: 'El Gouna',
    es: 'El Gouna',
    zh: '艾尔古纳',
  },
  dendera: {
    en: 'Dendera',
    ar: 'دندرة',
    de: 'Dendera',
    fr: 'Dendérah',
    it: 'Dendera',
    es: 'Déndera',
    zh: '丹德拉',
  },
  abydos: {
    en: 'Abydos',
    ar: 'أبيدوس',
    de: 'Abydos',
    fr: 'Abydos',
    it: 'Abidos',
    es: 'Abidos',
    zh: '阿拜多斯',
  },
  edfu: {
    en: 'Edfu',
    ar: 'إدفو',
    de: 'Edfu',
    fr: 'Edfou',
    it: 'Edfu',
    es: 'Edfu',
    zh: '埃德夫',
  },
  'kom ombo': {
    en: 'Kom Ombo',
    ar: 'كوم أمبو',
    de: 'Kom Ombo',
    fr: 'Kom Ombo',
    it: 'Kom Ombo',
    es: 'Kom Ombo',
    zh: '康翁波',
  },
  'valley of the kings': {
    en: 'Valley of the Kings',
    ar: 'وادي الملوك',
    de: 'Tal der Könige',
    fr: 'Vallée des Rois',
    it: 'Valle dei Re',
    es: 'Valle de los Reyes',
    zh: '帝王谷',
  },
  karnak: {
    en: 'Karnak',
    ar: 'الكرنك',
    de: 'Karnak',
    fr: 'Karnak',
    it: 'Karnak',
    es: 'Karnak',
    zh: '卡纳克',
  },
  airport: {
    en: 'Airport',
    ar: 'المطار',
    de: 'Flughafen',
    fr: 'Aéroport',
    it: 'Aeroporto',
    es: 'Aeropuerto',
    zh: '机场',
  },
  city: {
    en: 'City',
    ar: 'المدينة',
    de: 'Stadt',
    fr: 'Ville',
    it: 'Città',
    es: 'Ciudad',
    zh: '市区',
  },
}

const BADGE_TRANSLATIONS: Record<string, Record<Language, string>> = {
  'Popular Route': {
    en: 'Popular Route',
    ar: 'مسار مميز',
    de: 'Beliebte Route',
    fr: 'Route populaire',
    it: 'Percorso popolare',
    es: 'Ruta popular',
    zh: '热门路线',
  },
  'Airport Transfer': {
    en: 'Airport Transfer',
    ar: 'توصيل مطارات',
    de: 'Flughafentransfer',
    fr: 'Transfert aéroport',
    it: 'Trasferimento aeroporto',
    es: 'Traslado aeropuerto',
    zh: '机场接送',
  },
  'VIP Excursion': {
    en: 'VIP Excursion',
    ar: 'رحلة VIP مميزة',
    de: 'VIP Ausflug',
    fr: 'Excursion VIP',
    it: 'Escursione VIP',
    es: 'Excursión VIP',
    zh: 'VIP专属行程',
  },
  'Full Day Tour': {
    en: 'Full Day Tour',
    ar: 'رحلة يوم كامل',
    de: 'Ganztagesausflug',
    fr: 'Excursion journée complète',
    it: 'Tour di un giorno intero',
    es: 'Tour de día completo',
    zh: '一日游全览',
  },
}

function translateLocationsInText(text: string, lang: Language): string {
  if (!text || lang === 'en') return text

  let res = text
  for (const [key, map] of Object.entries(CITY_TRANSLATIONS)) {
    const target = map[lang]
    if (target) {
      // Regex replace case-insensitive
      const reg = new RegExp(`\\b${key}\\b`, 'gi')
      res = res.replace(reg, target)
    }
  }

  // Common transit terms
  if (lang === 'ar') {
    res = res.replace(/\bto\b/gi, 'إلى')
      .replace(/\b(Hotel|Cruise|Airport)\b/gi, (m) => {
        if (/hotel/i.test(m)) return 'فندق'
        if (/cruise/i.test(m)) return 'كروز'
        return 'مطار'
      })
      .replace(/\bhrs\b/gi, 'ساعات')
      .replace(/\bhr\b/gi, 'ساعة')
  } else if (lang === 'fr') {
    res = res.replace(/\bto\b/gi, 'à')
      .replace(/\bhrs\b/gi, 'h')
  } else if (lang === 'de') {
    res = res.replace(/\bto\b/gi, 'nach')
      .replace(/\bhrs\b/gi, 'Std.')
  } else if (lang === 'it') {
    res = res.replace(/\bto\b/gi, 'a')
      .replace(/\bhrs\b/gi, 'ore')
  } else if (lang === 'es') {
    res = res.replace(/\bto\b/gi, 'a')
      .replace(/\bhrs\b/gi, 'hrs')
  } else if (lang === 'zh') {
    res = res.replace(/\bto\b/gi, '至')
      .replace(/\bhrs\b/gi, '小时')
  }

  return res
}

export function autoTranslateRoute(input: {
  name: string
  pickup?: string
  dropoff?: string
  description?: string
  duration?: string
  distance?: string
  badge?: string
  category?: string
}): Record<Language, LocalizedTripData> {
  const languages: Language[] = ['en', 'ar', 'de', 'fr', 'it', 'es', 'zh']
  const result: Partial<Record<Language, LocalizedTripData>> = {}

  for (const lang of languages) {
    if (lang === 'en') {
      result.en = {
        title: input.name,
        pickup: input.pickup || 'Luxor',
        dropoff: input.dropoff || 'Destination',
        duration: input.duration || 'Flexible',
        distance: input.distance || 'Comfortable transfer',
        badge: input.badge || 'Popular Route',
        description: input.description || `Direct private transfer with executive air-conditioned fleet.`,
        highlights: [
          'Complimentary "Meet & Greet"',
          'Freezing air conditioning & chilled water',
          'Licensed executive tourism chauffeur',
          'Zero advance deposit needed'
        ]
      }
      continue
    }

    const translatedTitle = translateLocationsInText(input.name, lang)
    const translatedPickup = translateLocationsInText(input.pickup || 'Luxor', lang)
    const translatedDropoff = translateLocationsInText(input.dropoff || 'Destination', lang)
    const translatedDuration = translateLocationsInText(input.duration || 'Flexible', lang)
    const translatedDistance = translateLocationsInText(input.distance || 'Comfortable transfer', lang)
    const translatedBadge = input.badge && BADGE_TRANSLATIONS[input.badge]?.[lang]
      ? BADGE_TRANSLATIONS[input.badge][lang]
      : input.badge || 'Popular Route'

    let translatedDesc = input.description
      ? translateLocationsInText(input.description, lang)
      : ''

    if (!translatedDesc) {
      if (lang === 'ar') translatedDesc = `توصيل خاص مباشر ومريح بين ${translatedPickup} و ${translatedDropoff} بأسطول حديث ومكيف.`
      else if (lang === 'de') translatedDesc = `Direkter und komfortabler privater Transfer zwischen ${translatedPickup} und ${translatedDropoff} mit moderner klimatisierter Flotte.`
      else if (lang === 'fr') translatedDesc = `Transfert privé direct et confortable entre ${translatedPickup} et ${translatedDropoff} avec flotte moderne climatisée.`
      else if (lang === 'it') translatedDesc = `Trasferimento privato diretto e confortevole tra ${translatedPickup} e ${translatedDropoff} con flotta moderna climatizzata.`
      else if (lang === 'es') translatedDesc = `Traslado privado directo y cómodo entre ${translatedPickup} y ${translatedDropoff} con flota moderna y climatizada.`
      else if (lang === 'zh') translatedDesc = `${translatedPickup} 与 ${translatedDropoff} 之间直达舒适的私人包车接送，配备现代冷气车队。`
    }

    result[lang] = {
      title: translatedTitle,
      pickup: translatedPickup,
      dropoff: translatedDropoff,
      duration: translatedDuration,
      distance: translatedDistance,
      badge: translatedBadge,
      description: translatedDesc,
      highlights: [
        lang === 'ar' ? 'استقبال VIP مجاني' : 'Complimentary Meet & Greet',
        lang === 'ar' ? 'تكييف قوي ومياه مثلجة' : 'Freezing air conditioning & chilled water',
        lang === 'ar' ? 'سائق سياحي مرخص ومحترف' : 'Licensed executive tourism chauffeur',
        lang === 'ar' ? 'بدون أي عربون مسبق' : 'Zero advance deposit needed'
      ]
    }
  }

  return result as Record<Language, LocalizedTripData>
}
