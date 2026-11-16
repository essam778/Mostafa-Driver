import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

export type Language = 'en' | 'ar'

export interface I18nContextType {
  lang: Language
  setLang: (lang: Language) => void
  isRtl: boolean
  t: (key: string) => string
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Nav
    'nav.trips': 'Trips & Rates',
    'nav.about': 'About Mostafa',
    'nav.reviews': 'Reviews',
    'nav.signin': 'Sign In',
    'nav.dashboard': 'Dashboard',
    'nav.admin': 'Admin Console',
    'nav.bookNow': 'Book Now',
    'nav.logout': 'Log Out',
    'nav.bookPrivate': 'Book a Private Trip',

    // Hero
    'hero.explore': 'Explore Egypt with',
    'hero.captainName': 'Captain Mostafa',
    'hero.sub': 'Private journeys from Luxor to West Bank, Aswan, Red Sea, and Cairo. Clean air-conditioned car. Pay cash at destination.',
    'hero.viewTrips': 'View Trips & Rates',
    'hero.bookCustom': 'Book Custom Ride',

    // Trips
    'trips.label': 'Destinations & Transfers',
    'trips.heading': 'Choose your journey from Luxor.',
    'trips.currency': 'Currency:',
    'trips.bookBtn': 'Book',
    'trips.customTitle': 'Need a custom route or hotel pickup?',
    'trips.customSub': 'Captain Mostafa travels anywhere in Egypt. Custom stops, temple waiting, and multi-day drops.',
    'trips.customBtn': 'Request Custom Route',
    'trips.swipe': '👉 Swipe left',
    'trips.popularRoutes': 'Popular Routes',
    'trips.estimated': 'Estimated',

    // Meet Mostafa
    'about.label': 'Authentic Egyptian Hospitality',
    'about.heading': 'Travel Luxor with a trusted local friend.',
    'about.badge': 'Your Host & Captain',
    'about.experience': 'Born & Raised in Luxor · 12+ Years Experience',
    'about.bio': 'Ahlan wa sahlan! Welcome to my hometown. Visiting Egypt should feel magical, relaxing, and completely safe. When you book a ride with me, you get a clean modern car, honest upfront pricing in cash, and absolute respect for your pace.',
    'about.f1.title': 'Cold Air Conditioning',
    'about.f1.desc': 'Modern Toyota Hiace / Sedan with chilled bottled water.',
    'about.f2.title': 'Official Tourism License',
    'about.f2.desc': 'Police & checkpoint clearance across Egypt.',
    'about.f3.title': 'Zero Commission Traps',
    'about.f3.desc': 'No forced detours to souvenir bazaars.',
    'about.f4.title': 'Pay Cash on Dropoff',
    'about.f4.desc': 'Pay in EGP, USD, or EUR at destination.',
    'about.bookWith': 'Book with Mostafa',
    'about.whatsapp': 'WhatsApp Mostafa',

    // Reviews
    'reviews.label': 'Traveler Feedback',
    'reviews.heading': 'Loved by travelers from around the world.',
    'reviews.sub': 'Authentic reviews submitted by travelers who booked their private journey in Luxor with Captain Mostafa.',
    'reviews.writeBtn': 'Write a Review',
    'reviews.empty': 'No reviews yet',
    'reviews.emptySub': 'Have you recently traveled with Captain Mostafa in Luxor? Click the button above to leave the first review!',
    'reviews.modalTitle': 'Write a Traveler Review',
    'reviews.modalSub': 'Share your honest feedback about your ride with Captain Mostafa.',
    'reviews.yourName': 'Your Name',
    'reviews.yourCountry': 'Your Country',
    'reviews.rating': 'Your Rating',
    'reviews.reviewText': 'Your Review',
    'reviews.reviewPlaceholder': 'Tell other travelers about your ride, the AC, safety, and Mostafa’s hospitality...',
    'reviews.submit': 'Submit Verified Review',
    'reviews.submitting': 'Submitting…',
    'reviews.success': 'Thank you! Your review has been submitted for verification.',

    // Booking
    'booking.label': 'Direct Reservation',
    'booking.heading': 'Reserve your private ride.',
    'booking.sub': 'Pay cash at dropoff. Captain Mostafa confirms directly via WhatsApp.',
    'booking.signedInAs': 'Signed in as',
    'booking.tripAutoLink': 'This trip will automatically link to your Traveler Dashboard.',
    'booking.step1': '1. Trip details',
    'booking.step2': '2. Your contact',
    'booking.selectedRoute': 'Selected Route',
    'booking.destination': 'Destination / Tour Package',
    'booking.pickup': 'Pickup Location',
    'booking.pickupPlaceholder': 'e.g. Steigenberger Hotel, Luxor Airport',
    'booking.dropoff': 'Dropoff Destination',
    'booking.dropoffPlaceholder': 'e.g. Valley of the Kings, Aswan Hotel',
    'booking.when': 'Pickup Date & Time',
    'booking.travelersGroup': 'Travelers & Luggage',
    'booking.passengers': 'Travelers',
    'booking.guests': 'Guests',
    'booking.bags': 'Luggage',
    'booking.bagsLabel': 'Bags',
    'booking.estPrice': 'Estimated Cash Price',
    'booking.ratesNotice': 'Rates update daily. You pay Mostafa in cash in EGP at drop-off.',
    'booking.customRoute': 'Custom route — Mostafa will quote directly',
    'booking.noCard': 'No Card Needed · Zero Deposit',
    'booking.continue': 'Continue',
    'booking.back': 'Back',
    'booking.route': 'Route',
    'booking.name': 'Full Name (or lead traveler)',
    'booking.namePlaceholder': 'e.g. Sarah Jenkins',
    'booking.phone': 'WhatsApp or Phone Number',
    'booking.phonePlaceholder': 'e.g. +44 7123 456789 (include country code)',
    'booking.email': 'Email (Optional, for backup confirmation)',
    'booking.notes': 'Special Requests / Flight Number / Notes',
    'booking.notesPlaceholder': 'Flight number for airport pickup, child seat needed, specific temple stops, etc.',
    'booking.sendRequest': 'Send Booking Request',
    'booking.submitting': 'Submitting request to Mostafa…',
    'booking.recordedNotice': 'Your request is recorded. Captain Mostafa will confirm your trip shortly.',
    'booking.quoteOnRequest': 'Quote on request',

    // FAQ
    'faq.label': 'Quick Answers',
    'faq.heading': 'Frequently Asked Questions',
    'faq.q1': 'How do I pay? Do you accept cards?',
    'faq.a1': 'No credit cards needed online. You pay Captain Mostafa directly in cash in Egyptian Pounds (EGP) at the end of the trip. Converted currency prices are display-only daily estimates.',
    'faq.q2': 'What if my flight or train is delayed?',
    'faq.a2': 'Mostafa monitors your flight or train number for free. He will be waiting for you holding a sign with your name at zero extra charge.',
    'faq.q3': 'Will the driver rush me at temples?',
    'faq.a3': 'Never. All rides are 100% private. You set your own pace and Mostafa waits as long as you want.',
    'faq.q4': 'Are there forced souvenir stops?',
    'faq.a4': 'Zero commission stops. Mostafa never forces you into unwanted alabaster or perfume shops.',

    // WhatsApp
    'whatsapp.chatWith': 'Have a question? Chat with Mostafa',

    // Footer
    'footer.mission': 'Upper Egypt’s premier private chauffeur and sightseeing service. Reliable, punctual door-to-door journeys connecting Luxor, Aswan, Hurghada, and Cairo.',
    'footer.chat': 'Chat on WhatsApp',
    'footer.call': 'Call Directly',
    'footer.backToTop': 'Back to Top',
    'footer.adminAccess': 'Admin Access',
    'footer.rights': 'Ride Luxor. Private Chauffeur & Tour Service. All rights reserved.',
    'footer.excursions': 'Popular Excursions',
    'footer.navigation': 'Traveler Navigation',
    'footer.base': 'Base: Luxor, Nile Valley, Egypt',
    'footer.installApp': 'Install App',
  },
  ar: {
    // Nav
    'nav.trips': 'الرحلات والأسعار',
    'nav.about': 'عن الكابتن مصطفى',
    'nav.reviews': 'آراء المسافرين',
    'nav.signin': 'تسجيل الدخول',
    'nav.dashboard': 'لوحة الحجوزات',
    'nav.admin': 'لوحة الكابتن',
    'nav.bookNow': 'احجز الآن',
    'nav.logout': 'تسجيل خروج',
    'nav.bookPrivate': 'احجز رحلة خاصة',

    // Hero
    'hero.explore': 'اكتشف سحر مصر مع',
    'hero.captainName': 'الكابتن مصطفى',
    'hero.sub': 'رحلات وتوصيلات سياحية خاصة من الأقصر إلى البر الغربي، أسوان، البحر الأحمر، والقاهرة. سيارة حديثة ومكيفة، ودفع كاش عند الوصول.',
    'hero.viewTrips': 'عرض الرحلات والأسعار',
    'hero.bookCustom': 'حجز مشوار خاص',

    // Trips
    'trips.label': 'الوجهات والتنقلات السياحية',
    'trips.heading': 'اختر وجهتك من قلب الأقصر.',
    'trips.currency': 'العملة:',
    'trips.bookBtn': 'حجز',
    'trips.customTitle': 'هل تحتاج وجهة خاصة أو استقبال من المطار والفندق؟',
    'trips.customSub': 'الكابتن مصطفى يسافر إلى أي مكان في مصر مع انتظار المعابد والتنقلات المخصصة.',
    'trips.customBtn': 'طلب مشوار مخصص',
    'trips.swipe': '👈 اسحب للتنقل',
    'trips.popularRoutes': 'أشهر الرحلات',
    'trips.estimated': 'تقديري',

    // Meet Mostafa
    'about.label': 'كرم الضيافة الصعيدية الأصيلة',
    'about.heading': 'سافر في الأقصر مع ابن البلد وصديقك الموثوق.',
    'about.badge': 'سائقك ومضيفك السياحي',
    'about.experience': 'ابن الأقصر · أكثر من 12 عاماً من الخبرة السياحية',
    'about.bio': 'أهلاً وسهلاً بكم في مدينتي الأقصر! زيارة مصر يجب أن تكون تجربة ساحرة، مريحة، وآمنة تماماً. عند حجز رحلتك معي، ستحصل على سيارة نظيفة ومكيفة، وأسعار عادلة وواضحة كاش، مع احترام كامل لوقتك ورغباتك.',
    'about.f1.title': 'تكييف عالي البرودة ومياه مثلجة',
    'about.f1.desc': 'تويوتا هايس / سيدان حديثة ومكيفة مع مياه معدنية مثلجة.',
    'about.f2.title': 'تصريح سياحي رسمي معتمد',
    'about.f2.desc': 'مرور آمن وسريع بكافة الكمائن ونقاط التفتيش في مصر.',
    'about.f3.title': 'بدون بازرات أو إجبار على التسوق',
    'about.f3.desc': 'رحلتك خاصة 100% بدون أي توقفات غير مرغوبة.',
    'about.f4.title': 'الدفع كاش عند الوصول',
    'about.f4.desc': 'الدفع بالجنيه المصري، الدولار، أو اليورو عند انتهاء الرحلة.',
    'about.bookWith': 'احجز مع مصطفى',
    'about.whatsapp': 'محادثة واتساب مباشرة',

    // Reviews
    'reviews.label': 'تقييمات المسافرين',
    'reviews.heading': 'ثقة وسعادة المسافرين من مختلف دول العالم.',
    'reviews.sub': 'تقييمات حقيقية من سياح حجزوا رحلاتهم وتنقلاتهم الخاصة في الأقصر مع الكابتن مصطفى.',
    'reviews.writeBtn': 'أضف تقييمك',
    'reviews.empty': 'لا توجد تقييمات حتى الآن',
    'reviews.emptySub': 'هل سافرت مؤخراً مع الكابتن مصطفى؟ اضغط الزر أعلاه وشارك تجربتك!',
    'reviews.modalTitle': 'أضف تقييمك للرحلة',
    'reviews.modalSub': 'شارك رأيك الصادق وتجربتك مع الكابتن مصطفى.',
    'reviews.yourName': 'الاسم',
    'reviews.yourCountry': 'الدولة',
    'reviews.rating': 'التقييم',
    'reviews.reviewText': 'تفاصيل تجربتك',
    'reviews.reviewPlaceholder': 'أخبر المسافرين عن تجربتك مع السيارة، التكييف، الأمان، وكرم ضيافة مصطفى...',
    'reviews.submit': 'إرسال التقييم',
    'reviews.submitting': 'جاري الإرسال…',
    'reviews.success': 'شكراً لك! تم إرسال تقييمك بنجاح.',

    // Booking
    'booking.label': 'حجز المشوار المباشر',
    'booking.heading': 'احجز سيارتك وسائقك الخاص الآن.',
    'booking.sub': 'الدفع كاش عند الوصول. الكابتن مصطفى يؤكد الحجز فوراً عبر الواتساب.',
    'booking.signedInAs': 'مسجّل الدخول باسم',
    'booking.tripAutoLink': 'سيتم ربط هذه الرحلة تلقائياً بلوحة حجوزاتك.',
    'booking.step1': '١. تفاصيل المشوار',
    'booking.step2': '٢. بيانات التواصل',
    'booking.selectedRoute': 'الرحلة المختارة',
    'booking.destination': 'الوجهة / البرنامج السياحي',
    'booking.pickup': 'مكان الالتقاء',
    'booking.pickupPlaceholder': 'مثال: فندق شتايجنبرجر، مطار الأقصر',
    'booking.dropoff': 'مكان الوصول',
    'booking.dropoffPlaceholder': 'مثال: وادي الملوك، فندق بأسوان',
    'booking.when': 'تاريخ ووقت التحرك',
    'booking.travelersGroup': 'الركاب والحقائب',
    'booking.passengers': 'المسافرين',
    'booking.guests': 'ركاب',
    'booking.bags': 'الحقائب',
    'booking.bagsLabel': 'حقائب',
    'booking.estPrice': 'السعر التقديري كاش',
    'booking.ratesNotice': 'الأسعار محدثة يومياً. الدفع كاش للمصطفى بالجنيه المصري عند الوصول.',
    'booking.customRoute': 'مشوار مخصص — سيحدد الكابتن مصطفى السعر مباشرة',
    'booking.noCard': 'بدون بطاقة بنكية · بدون عربون مسبق',
    'booking.continue': 'متابعة',
    'booking.back': 'رجوع',
    'booking.route': 'خط السير',
    'booking.name': 'الاسم بالكامل (أو المسافر الرئيسي)',
    'booking.namePlaceholder': 'مثال: أحمد مصطفى',
    'booking.phone': 'رقم الواتساب أو الهاتف',
    'booking.phonePlaceholder': 'مثال: 01012345678 (مع كود الدولة)',
    'booking.email': 'البريد الإلكتروني (اختياري، لتأكيد إضافي)',
    'booking.notes': 'ملاحظات إضافية / رقم الرحلة الجوية / طلبات خاصة',
    'booking.notesPlaceholder': 'رقم رحلة الطيران للاستقبال من المطار، مقعد أطفال، توقفات إضافية...',
    'booking.sendRequest': 'إرسال طلب الحجز',
    'booking.submitting': 'جاري إرسال طلبك للكابتن مصطفى…',
    'booking.recordedNotice': 'تم تسجيل طلبك بنجاح. سيتواصل معك الكابتن مصطفى لتأكيد الرحلة قريباً.',
    'booking.quoteOnRequest': 'السعر يحدد عند الطلب',

    // FAQ
    'faq.label': 'إجابات سريعة',
    'faq.heading': 'الأسئلة الشائعة',
    'faq.q1': 'كيف أدفع؟ وهل تقبلون بطاقات الائتمان؟',
    'faq.a1': 'لا حاجة لبطاقات الائتمان أونلاين. الدفع كاش مباشرة للكابتن مصطفى بالجنيه المصري في نهاية المشوار. أسعار العملات الأخرى هي أسعار تقريبية يومية.',
    'faq.q2': 'ماذا لو تأخرت طائرتي أو قطاري؟',
    'faq.a2': 'الكابتن مصطفى يتابع رقم رحلتك الجوية أو القطار مجاناً، وسيكون بانتظارك في صالة الوصول مع لافتة باسمك دون أي تكلفة إضافية.',
    'faq.q3': 'هل سيتعجلني السائق في المعابد والمزارات؟',
    'faq.a3': 'أبداً، جميع الرحلات خاصة تماماً وبراحتك 100%. تحدد وقتك كما تحب والكابتن مصطفى ينتظرك حتى تنتهي من زيارتك.',
    'faq.q4': 'هل هناك توقفات إجبارية في محلات أو بازارات سياحية؟',
    'faq.a4': 'صفر عمولات وبازارات. الكابتن مصطفى لا يفرض عليك أي محلات أو توقفات غير مرغوبة إطلاقاً.',

    // WhatsApp
    'whatsapp.chatWith': 'عندك أي استفسار؟ تواصل مع الكابتن مصطفى',

    // Footer
    'footer.mission': 'خدمة التوصيل والجولات السياحية الخاصة الرائدة في الأقصر وصعيد مصر. رحلات مريحة ودقيقة بين الأقصر، أسوان، الغردقة، والقاهرة.',
    'footer.chat': 'واتساب الكابتن مصطفى',
    'footer.call': 'اتصال هاتفي مباشر',
    'footer.backToTop': 'للأعلى',
    'footer.adminAccess': 'دخول الإدارة',
    'footer.rights': 'رايد الأقصر (Ride Luxor). جميع الحقوق محفوظة.',
    'footer.excursions': 'أشهر الجولات السياحية',
    'footer.navigation': 'روابط المسافر السريعة',
    'footer.base': 'المقر الرئيسي: الأقصر، وادي النيل، مصر',
    'footer.installApp': 'تثبيت التطبيق',
  },
}

const I18nContext = createContext<I18nContextType | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem('ride_luxor_lang')
      if (stored === 'ar' || stored === 'en') return stored
      // Detect browser language
      if (typeof navigator !== 'undefined' && navigator.language?.startsWith('ar')) {
        return 'ar'
      }
    } catch {
      // Storage unavailable
    }
    return 'en'
  })

  useEffect(() => {
    try {
      localStorage.setItem('ride_luxor_lang', lang)
    } catch {
      // Storage unavailable
    }
    // Update HTML dir and lang
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const setLang = (next: Language) => {
    setLangState(next)
  }

  const t = (key: string): string => {
    return translations[lang]?.[key] ?? translations.en[key] ?? key
  }

  const isRtl = lang === 'ar'

  return (
    <I18nContext.Provider value={{ lang, setLang, isRtl, t }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
