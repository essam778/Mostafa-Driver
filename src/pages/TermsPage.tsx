import { Link } from 'react-router-dom'
import { FileText, ArrowLeft, DollarSign, Car, CalendarX, ShieldCheck, PhoneCall } from 'lucide-react'
import { useI18n, Language } from '../context/I18nContext'
import { APP_CONFIG } from '../lib/config'
import SeoHead from '../components/SeoHead'

interface TermsContent {
  title: string
  lastUpdated: string
  intro: string
  serviceTitle: string
  serviceText: string
  pricingTitle: string
  pricingText: string
  cancelTitle: string
  cancelText: string
  conductTitle: string
  conductText: string
  flightTitle: string
  flightText: string
  contactTitle: string
  contactText: string
  backHome: string
}

const TERMS_TEXTS: Record<Language, TermsContent> = {
  en: {
    title: 'Terms of Service',
    lastUpdated: 'Last Updated: November 2026',
    intro:
      'Welcome to Submarina Trips. By making a booking through our website, you agree to these clear and straightforward terms regarding our private transfer and excursion services in Egypt.',
    serviceTitle: '1. Private Chauffeur Service',
    serviceText:
      'Submarina Trips provides dedicated private chauffeur transportation and sightseeing transfers in Luxor, Aswan, Hurghada, Cairo, and connecting Egyptian cities. All transfers are private for you and your travel party.',
    pricingTitle: '2. Transparent USD Cash Pricing',
    pricingText:
      'All quoted prices are in USD. Payment is made directly in cash (USD) to your driver upon arrival at your drop-off destination. We do not require credit card pre-payments or hidden transaction fees.',
    cancelTitle: '3. Cancellation & Modification Policy',
    cancelText:
      'You may cancel or request schedule changes at any time prior to your pickup date using the private tracking link emailed to you, or by messaging Captain Mostafa directly on WhatsApp without cancellation penalties.',
    conductTitle: '4. Vehicle Capacity & Luggage',
    conductText:
      'Please ensure the number of travelers and luggage bags aligns with your selected vehicle (Sedan up to 3 pax, VIP Luxury up to 3 pax, HiAce Van up to 8 pax). Maximum allowed party size is 15 passengers.',
    flightTitle: '5. Airport Pickups & Delay Monitoring',
    flightText:
      'For airport transfers, we monitor inbound flights when flight details are provided. Your driver will greet you at the arrival terminal exit holding a Submarina Trips sign.',
    contactTitle: '6. Direct Contact & Support',
    contactText:
      'If you have special itinerary requests or questions, reach out directly to Captain Mostafa on WhatsApp at +20 101 084 6281 or via email at submarinatrips@gmail.com.',
    backHome: 'Back to Home',
  },
  ar: {
    title: 'شروط الخدمة',
    lastUpdated: 'آخر تحديث: نوفمبر 2026',
    intro:
      'أهلاً بك في سوبمارينا تريبس. عند إجراء حجز عبر موقعنا، فإنك توافق على هذه الشروط البسيطة والواضحة لخدمات النقل والرحلات السياحية الخاصة في مصر.',
    serviceTitle: '1. طبيعة الخدمة',
    serviceText:
      'توفر سوبمارينا تريبس خدمات نقل سياحي وسائق خاص في الأقصر، أسوان، الغردقة، القاهرة، وكافة المزارات السياحية في مصر. جميع الرحلات خاصة بك وبمجموعتك فقط.',
    pricingTitle: '2. أسعار واضحة ودفع نقدي بالدولار',
    pricingText:
      'كافة الأسعار المعروضة محددة بالدولار الأمريكي (USD). يتم الدفع نقداً باليد للسائق مباشرة عند الوصول إلى وجهتك النهائية بدون أي رسوم خفية أو بطاقات بنكية.',
    cancelTitle: '3. سياسة الإلغاء والتعديل',
    cancelText:
      'يمكنك إلغاء الرحلة أو تعديل موعدها في أي وقت قبل التحرك عبر رابط متابعة الحجز الخاص بك أو عبر مراسلة الكابتن مصطفى مباشرة على واتساب دون أي غرامات.',
    conductTitle: '4. سعة الركاب والحقائب',
    conductText:
      'يرجى الالتزام بسعة المركبة المختارة (سيدان حتى 3 ركاب، ليموزين VIP حتى 3 ركاب، وفان هاي إس حتى 8 ركاب). الحد الأقصى لأي مجموعة هو 15 راكباً.',
    flightTitle: '5. استقبال المطارات ومتابعة الرحلات',
    flightText:
      'في رحلات استقبال المطار، نتابع مواعيد وصول الرحلات في حال تزويدنا برقم الرحلة، وسيكون السائق في انتظارك عند مخرج صالة الوصول بلافتة ترحيبية.',
    contactTitle: '6. التواصل المباشر',
    contactText:
      'لأي استفسارات خاصة أو تعديلات على مسار الرحلة، يمكنك التواصل مباشرة مع الكابتن مصطفى عبر واتساب +201010846281 أو البريد الإلكتروني submarinatrips@gmail.com.',
    backHome: 'العودة للرئيسية',
  },
  de: {
    title: 'Nutzungsbedingungen',
    lastUpdated: 'Zuletzt aktualisiert: November 2026',
    intro:
      'Willkommen bei Submarina Trips. Mit Ihrer Buchung stimmen Sie unseren klaren und fairen Geschäftsbedingungen für private Transfers in Ägypten zu.',
    serviceTitle: '1. Privater Chauffeurservice',
    serviceText:
      'Wir bieten exklusive private Fahrten und Rundreisen in Luxor, Assuan, Hurghada, Kairo und ganz Ägypten an. Alle Fahrten sind privat für Ihre Reisegruppe.',
    pricingTitle: '2. Feste Barzahlung in USD',
    pricingText:
      'Alle angegebenen Preise verstehen sich in USD. Die Bezahlung erfolgt in bar direkt beim Fahrer am Zielort. Keine versteckten Gebühren.',
    cancelTitle: '3. Stornierungsrichtlinie',
    cancelText:
      'Sie können Ihre Buchung jederzeit vor der Fahrt über Ihren privaten Tracking-Link oder per WhatsApp an Kapitän Mostafa kostenfrei stornieren.',
    conductTitle: '4. Fahrzeugkapazitäten',
    conductText:
      'Bitte beachten Sie die Sitz- und Gepäckkapazitäten des gebuchten Fahrzeugs (Sedan bis 3 Personen, VIP bis 3 Personen, HiAce Minivan bis 8 Personen).',
    flightTitle: '5. Flughafenabholung',
    flightText:
      'Bei Flughafenabholungen überwachen wir Ihre Ankunftszeit und empfangen Sie mit einem Namensschild am Ausgang des Terminals.',
    contactTitle: '6. Support & Kontakt',
    contactText:
      'Kapitän Mostafa steht Ihnen jederzeit per WhatsApp unter +20 101 084 6281 oder per E-Mail an submarinatrips@gmail.com zur Verfügung.',
    backHome: 'Zurück zur Startseite',
  },
  es: {
    title: 'Términos del Servicio',
    lastUpdated: 'Última actualización: Noviembre 2026',
    intro:
      'Bienvenido a Submarina Trips. Al realizar una reserva, usted acepta estos términos claros para nuestros traslados privados en Egipto.',
    serviceTitle: '1. Servicio de Traslado Privado',
    serviceText:
      'Ofrecemos transporte privado con chófer profesional en Luxor, Asuán, Hurghada, El Cairo y rutas turísticas en todo Egipto, exclusivo para su grupo.',
    pricingTitle: '2. Precios en USD en efectivo',
    pricingText:
      'Todos los precios se indican en USD. El pago se efectúa en efectivo directamente al conductor al llegar a su destino, sin recargos ocultos.',
    cancelTitle: '3. Política de Cancelación',
    cancelText:
      'Puede cancelar o modificar su reserva en cualquier momento antes del viaje a través de su enlace privado o por WhatsApp sin coste de cancelación.',
    conductTitle: '4. Capacidad y Equipaje',
    conductText:
      'Asegúrese de respetar la capacidad de pasajeros y equipaje del vehículo seleccionado (Sedán hasta 3 pax, VIP hasta 3 pax, HiAce hasta 8 pax).',
    flightTitle: '5. Recogidas en el Aeropuerto',
    flightText:
      'Monitoreamos los vuelos para adaptarnos a posibles retrasos. El chófer le esperará a la salida de la terminal con un cartel de bienvenida.',
    contactTitle: '6. Contacto Directo',
    contactText:
      'Para consultas o peticiones especiales, contacte directamente con el Capitán Mostafa por WhatsApp (+20 101 084 6281) o correo (submarinatrips@gmail.com).',
    backHome: 'Volver al Inicio',
  },
  fr: {
    title: 'Conditions d’Utilisation',
    lastUpdated: 'Dernière mise à jour : Novembre 2026',
    intro:
      'Bienvenue chez Submarina Trips. En effectuant une réservation, vous acceptez nos conditions claires pour vos transferts privés en Égypte.',
    serviceTitle: '1. Service de Chauffeur Privé',
    serviceText:
      'Nous assurons des transferts privés et excursions personnalisées à Louxor, Assouan, Hurghada, Le Caire et dans toute l’Égypte, exclusivement pour votre groupe.',
    pricingTitle: '2. Tarifs fixes en espèces USD',
    pricingText:
      'Tous les tarifs sont en USD. Le règlement s’effectue en espèces directement auprès du chauffeur à votre arrivée à destination, sans frais cachés.',
    cancelTitle: '3. Annulation et Modification',
    cancelText:
      'Vous pouvez annuler ou modifier votre réservation gratuitement à tout moment avant la prise en charge via votre lien de suivi ou par WhatsApp.',
    conductTitle: '4. Capacité et Bagages',
    conductText:
      'Veuillez respecter la capacité du véhicule choisi (Berline jusqu’à 3 passagers, VIP jusqu’à 3 passagers, Minivan HiAce jusqu’à 8 passagers).',
    flightTitle: '5. Accueil Aéroport',
    flightText:
      'Nous suivons les vols en temps réel pour nous adapter aux retards. Votre chauffeur vous attendra à la sortie du terminal avec une pancarte.',
    contactTitle: '6. Contact Direct',
    contactText:
      'Pour toute question, contactez directement le Capitaine Mostafa sur WhatsApp au +20 101 084 6281 ou par e-mail à submarinatrips@gmail.com.',
    backHome: 'Retour à l’accueil',
  },
  it: {
    title: 'Termini di Servizio',
    lastUpdated: 'Ultimo aggiornamento: Novembre 2026',
    intro:
      'Benvenuti in Submarina Trips. Effettuando una prenotazione, accetti questi termini chiari e trasparenti per i trasferimenti privati in Egitto.',
    serviceTitle: '1. Servizio con Conducente Privato',
    serviceText:
      'Forniamo trasferimenti ed escursioni private a Luxor, Assuan, Hurghada, Il Cairo e in tutto l’Egitto, riservati esclusivamente al tuo gruppo.',
    pricingTitle: '2. Prezzi in contanti USD',
    pricingText:
      'Tutti i prezzi sono in USD. Il pagamento viene effettuato in contanti direttamente all’autista all’arrivo a destinazione, senza commissioni nascoste.',
    cancelTitle: '3. Cancellazioni e Modifiche',
    cancelText:
      'Puoi cancellare o modificare il transfer in qualsiasi momento prima del ritiro tramite il link privato o via WhatsApp senza penali.',
    conductTitle: '4. Capienza e Bagagli',
    conductText:
      'Rispetta la capienza del veicolo selezionato (Sedan fino a 3 pax, VIP fino a 3 pax, HiAce Van fino a 8 pax).',
    flightTitle: '5. Ritiro in Aeroporto',
    flightText:
      'Monitoriamo i voli per gestire eventuali ritardi. L’autista ti attenderà all’uscita del terminal con un cartello personalizzato.',
    contactTitle: '6. Assistenza Diretta',
    contactText:
      'Per qualsiasi richiesta, contatta direttamente il Capitano Mostafa su WhatsApp al +20 101 084 6281 o via email a submarinatrips@gmail.com.',
    backHome: 'Torna alla Home',
  },
  zh: {
    title: '服务条款',
    lastUpdated: '最后更新：2026年11月',
    intro:
      '欢迎使用 Submarina Trips。通过本站预订包车行程即表示您同意以下清晰明了的服务条款。',
    serviceTitle: '1. 私人包车与司导服务',
    serviceText:
      'Submarina Trips 为您在卢克索、阿斯旺、赫尔格达、开罗及全埃及提供专享私人包车交通及景点接送服务，全程仅为您及同行人员专享。',
    pricingTitle: '2. 透明美元现金支付',
    pricingText:
      '网站所有报价均为固定美元（USD）现金价格。到达目的地后直接以现金支付给司机，无任何在线扣款或隐藏收费。',
    cancelTitle: '3. 灵活免费取消政策',
    cancelText:
      '在行程出发前，您均可随时通过行程跟踪链接或直接通过 WhatsApp 联系穆斯塔法车长免费取消或更改时间，无取消费用。',
    conductTitle: '4. 车辆载客与行李规定',
    conductText:
      '请确保乘车人数及行李件数符合所选车型限制（轿车限3人、VIP豪华轿车限3人、海狮商务车限8人）。团体上限为15人。',
    flightTitle: '5. 机场接机与航班动态监测',
    flightText:
      '接机服务中我们将实时查询航班动态以应对延误。司机将在机场到达大厅出口手持接机牌迎接您。',
    contactTitle: '6. 直接联络与支持',
    contactText:
      '如有特殊行程需求，欢迎随时通过 WhatsApp（+20 101 084 6281）或邮箱（submarinatrips@gmail.com）与穆斯塔法车长直接沟通。',
    backHome: '返回首页',
  },
}

export default function TermsPage() {
  const { lang } = useI18n()
  const content = TERMS_TEXTS[lang] || TERMS_TEXTS.en

  return (
    <main className="min-h-screen bg-sand/30 px-4 pt-32 pb-24 sm:px-6 overflow-x-hidden">
      <SeoHead
        title={`${content.title} · Submarina Trips`}
        description={content.intro}
        lang={lang}
        path="terms"
      />
      <div className="mx-auto max-w-3xl">
        <Link
          to={`/${lang}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-nile hover:underline mb-6"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span>{content.backHome}</span>
        </Link>

        <div className="overflow-hidden rounded-3xl bg-white p-6 sm:p-12 shadow-xl border border-ink/10">
          <div className="flex items-center gap-3 pb-6 border-b border-ink/10">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-nile/10 text-nile">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-ink">{content.title}</h1>
              <p className="text-xs text-muted mt-0.5">{content.lastUpdated}</p>
            </div>
          </div>

          <p className="mt-6 text-sm text-slate-700 leading-relaxed">{content.intro}</p>

          <div className="mt-8 space-y-6">
            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Car className="h-4 w-4 text-nile" />
                <span>{content.serviceTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.serviceText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <DollarSign className="h-4 w-4 text-nile" />
                <span>{content.pricingTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.pricingText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <CalendarX className="h-4 w-4 text-nile" />
                <span>{content.cancelTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.cancelText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <ShieldCheck className="h-4 w-4 text-nile" />
                <span>{content.conductTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.conductText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Car className="h-4 w-4 text-nile" />
                <span>{content.flightTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.flightText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <PhoneCall className="h-4 w-4 text-nile" />
                <span>{content.contactTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.contactText}
              </p>
            </section>
          </div>

          <div className="mt-10 pt-6 border-t border-ink/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
            <span>Submarina Trips · Official Operations</span>
            <a
              href={`mailto:${APP_CONFIG.supportEmail}`}
              className="text-nile font-bold hover:underline"
            >
              {APP_CONFIG.supportEmail}
            </a>
          </div>
        </div>
      </div>
    </main>
  )
}
