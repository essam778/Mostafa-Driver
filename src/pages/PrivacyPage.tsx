import { Link } from 'react-router-dom'
import { Shield, ArrowLeft, Mail, Lock, Database, Clock, Trash2, Eye } from 'lucide-react'
import { useI18n, Language } from '../context/I18nContext'
import { APP_CONFIG } from '../lib/config'
import SeoHead from '../components/SeoHead'

interface PrivacyContent {
  title: string
  lastUpdated: string
  intro: string
  collectedTitle: string
  collectedText: string
  whoSeesTitle: string
  whoSeesText: string
  storageTitle: string
  storageText: string
  emailTitle: string
  emailText: string
  retentionTitle: string
  retentionText: string
  deletionTitle: string
  deletionText: string
  backHome: string
}

const PRIVACY_TEXTS: Record<Language, PrivacyContent> = {
  en: {
    title: 'Privacy Policy',
    lastUpdated: 'Last Updated: November 2026',
    intro:
      'At Submarina Trips, we respect your privacy. This policy explains what information we collect when you make a booking, why we need it, and how we handle your data.',
    collectedTitle: '1. What We Collect',
    collectedText:
      'We collect only the essential details required to coordinate your private transfer: lead passenger name, phone/WhatsApp number, optional email address, pickup date & time, pickup/drop-off locations, passenger count, luggage count, and optional notes.',
    whoSeesTitle: '2. Who Sees Your Information',
    whoSeesText:
      'Your booking details are accessed strictly by Captain Mostafa and the Submarina Trips dispatch operations to fulfill your transportation in Egypt. We never sell, rent, or share personal data with advertisers or third-party marketing brokers.',
    storageTitle: '3. Where It Is Stored',
    storageText:
      'All records are stored securely in Supabase (managed cloud database) with encrypted transport (TLS/SSL) and strict row-level security policies.',
    emailTitle: '4. Transactional Emails',
    emailText:
      'If you provide an email address, booking confirmations and driver updates are delivered through Resend (our transactional email provider). Resend uses your email exclusively for message delivery.',
    retentionTitle: '5. Data Retention',
    retentionText:
      'Booking records are kept as long as needed to operate the service and provide follow-up customer support for your trip in Egypt (decision flagged for owner review).',
    deletionTitle: '6. How to Request Deletion',
    deletionText:
      'You may request the complete deletion of your booking records and contact data at any time. Simply email us at submarinatrips@gmail.com and all matching records will be permanently removed.',
    backHome: 'Back to Home',
  },
  ar: {
    title: 'سياسة الخصوصية',
    lastUpdated: 'آخر تحديث: نوفمبر 2026',
    intro:
      'نحن في سوبمارينا تريبس نحترم خصوصيتك بالكامل. توضح هذه السياسة المعلومات التي نجمعها عند حجز رحلة وكيفية التعامل مع بياناتك بكل أمانة وشفافية.',
    collectedTitle: '1. البيانات التي نجمعها',
    collectedText:
      'نجمع فقط البيانات الضرورية لتنفيذ رحلتك الخاصة: اسم المسافر الأساسي، رقم الهاتف/واتساب، البريد الإلكتروني (اختياري)، موعد وتاريخ الرحلة، أماكن التحرك والوصول، عدد الركاب، الحقائب، والملاحظات الخاصة.',
    whoSeesTitle: '2. من يطلع على بياناتك',
    whoSeesText:
      'يطلع على بيانات الحجز فقط الكابتن مصطفى وفريق إدارة سوبمارينا تريبس للتنسيق وتأكيد النقل. لا نقوم مطلقاً ببيع أو تأجير أو مشاركة بياناتك مع أي شركات إعلانية أو جهات تسويقية.',
    storageTitle: '3. أين تُحفظ البيانات',
    storageText:
      'تُحفظ كافة سجلات الحجز بأمان في منصة Supabase السحابية مع تشفير كامل للاتصال (TLS/SSL) وسياسات أمان صارمة على مستوى السجلات.',
    emailTitle: '4. رسائل البريد الإلكتروني',
    emailText:
      'في حال تقديمك لبريد إلكتروني، يتم إرسال تأكيدات الحجز وحالة الرحلة عبر مزود الخدمة Resend، ويستخدم بريدك فقط لتسليم الرسائل المتعلقة برحلتك.',
    retentionTitle: '5. مدة الاحتفاظ بالبيانات',
    retentionText:
      'يتم الاحتفاظ ببيانات الحجز طالما كان ذلك ضرورياً لتشغيل الخدمة ودعم رحلتك في مصر (مسألة معروضة كقرار لإدارة المنصة).',
    deletionTitle: '6. طلب حذف البيانات',
    deletionText:
      'يمكنك في أي وقت طلب الحذف النهائي لكافة بياناتك وسجلات حجزك بمجرد مراسلتنا عبر البريد الإلكتروني submarinatrips@gmail.com وسيتم حذفها نهائياً فوراً.',
    backHome: 'العودة للرئيسية',
  },
  de: {
    title: 'Datenschutzerklärung',
    lastUpdated: 'Zuletzt aktualisiert: November 2026',
    intro:
      'Bei Submarina Trips respektieren wir Ihre Privatsphäre. Diese Erklärung erläutert transparent, welche Daten wir erfassen und wie wir damit umgehen.',
    collectedTitle: '1. Erfasste Daten',
    collectedText:
      'Wir erfassen ausschließlich die für Ihren privaten Transfer erforderlichen Informationen: Name des Hauptreisenden, Telefon/WhatsApp, optionale E-Mail-Adresse, Abholdatum und -uhrzeit, Abhol-/Zielorte, Anzahl der Fahrgäste und Gepäckstücke sowie Notizen.',
    whoSeesTitle: '2. Zugriff auf Ihre Daten',
    whoSeesText:
      'Ihre Daten werden ausschließlich von Kapitän Mostafa und der Submarina Trips Disposition zur Durchführung Ihrer Fahrt eingesehen. Ein Verkauf oder eine Weitergabe an Dritte erfolgt niemals.',
    storageTitle: '3. Speicherung',
    storageText:
      'Alle Buchungsdaten werden verschlüsselt in Supabase gespeichert und durch strenge Sicherheitsregeln geschützt.',
    emailTitle: '4. E-Mail-Versand',
    emailText:
      'Buchungsbestätigungen werden über den Anbieter Resend verschickt, ausschließlich für Mitteilungen zu Ihrer Buchung.',
    retentionTitle: '5. Aufbewahrungsdauer',
    retentionText:
      'Daten werden so lange aufbewahrt, wie dies für den Betrieb des Dienstes erforderlich ist (Entscheidung für den Inhaber).',
    deletionTitle: '6. Löschungsantrag',
    deletionText:
      'Sie können jederzeit die vollständige Löschung Ihrer Daten per E-Mail an submarinatrips@gmail.com beantragen.',
    backHome: 'Zurück zur Startseite',
  },
  es: {
    title: 'Política de Privacidad',
    lastUpdated: 'Última actualización: Noviembre 2026',
    intro:
      'En Submarina Trips respetamos su privacidad. Esta política explica de forma clara qué datos recopilamos y cómo los protegemos.',
    collectedTitle: '1. Datos recopilados',
    collectedText:
      'Recopilamos únicamente los datos necesarios para su traslado privado: nombre del pasajero principal, teléfono/WhatsApp, correo electrónico opcional, fecha y hora de recogida, origen/destino, número de pasajeros, maletas y notas especiales.',
    whoSeesTitle: '2. Quién accede a sus datos',
    whoSeesText:
      'Sus datos son consultados únicamente por el Capitán Mostafa y el equipo de Submarina Trips para coordinar su viaje. Nunca vendemos ni compartimos sus datos con fines publicitarios.',
    storageTitle: '3. Almacenamiento seguro',
    storageText:
      'Todos los registros se almacenan de forma segura en Supabase con cifrado TLS/SSL y estrictas políticas de acceso.',
    emailTitle: '4. Proveedor de correo',
    emailText:
      'Las confirmaciones por correo se gestionan a través de Resend, únicamente para notificaciones operativas de su reserva.',
    retentionTitle: '5. Retención de datos',
    retentionText:
      'Los registros se conservan el tiempo necesario para operar el servicio (decisión pendiente del propietario).',
    deletionTitle: '6. Solicitud de eliminación',
    deletionText:
      'Puede solicitar la eliminación completa de sus datos escribiendo a submarinatrips@gmail.com en cualquier momento.',
    backHome: 'Volver al Inicio',
  },
  fr: {
    title: 'Politique de Confidentialité',
    lastUpdated: 'Dernière mise à jour : Novembre 2026',
    intro:
      'Chez Submarina Trips, nous respectons votre vie privée. Cette politique détaille les données collectées pour vos transferts et leur gestion sécurisée.',
    collectedTitle: '1. Informations collectées',
    collectedText:
      'Nous collectons uniquement les informations indispensables à votre transport privé : nom du passager principal, téléphone/WhatsApp, e-mail facultatif, date et heure, lieux de prise en charge et de destination, nombre de passagers, bagages et remarques.',
    whoSeesTitle: '2. Accès aux données',
    whoSeesText:
      'Seuls le Capitaine Mostafa et l’équipe d’exploitation de Submarina Trips ont accès à vos données pour organiser votre transfert. Vos données ne sont jamais vendues ni cédées à des tiers.',
    storageTitle: '3. Hébergement et sécurité',
    storageText:
      'Toutes les données sont stockées de manière sécurisée dans la base Supabase avec chiffrement TLS et contrôle d’accès strict.',
    emailTitle: '4. Notifications e-mail',
    emailText:
      'Les e-mails de confirmation sont transmis via Resend strictement pour assurer le suivi de votre réservation.',
    retentionTitle: '5. Durée de conservation',
    retentionText:
      'Les données sont conservées aussi longtemps que nécessaire au bon fonctionnement du service (décision laissée au propriétaire).',
    deletionTitle: '6. Demande de suppression',
    deletionText:
      'Vous pouvez à tout moment demander la suppression définitive de vos données en écrivant à submarinatrips@gmail.com.',
    backHome: 'Retour à l’accueil',
  },
  it: {
    title: 'Informativa sulla Privacy',
    lastUpdated: 'Ultimo aggiornamento: Novembre 2026',
    intro:
      'In Submarina Trips rispettiamo la tua privacy. Questa informativa spiega con chiarezza quali dati raccogliamo e come li proteggiamo.',
    collectedTitle: '1. Dati raccolti',
    collectedText:
      'Raccogliamo solo i dettagli necessari al tuo transfer privato: nome del passeggero principale, numero di telefono/WhatsApp, e-mail facoltativa, data e ora, luoghi di partenza e arrivo, numero di passeggeri, bagagli e note.',
    whoSeesTitle: '2. Chi visualizza i tuoi dati',
    whoSeesText:
      'I tuoi dati sono visualizzati esclusivamente dal Capitano Mostafa e dal team di Submarina Trips per coordinare il servizio. Non vendiamo né cediamo dati a scopi di marketing.',
    storageTitle: '3. Archiviazione sicura',
    storageText:
      'Tutti i dati sono memorizzati in modo sicuro su Supabase con crittografia TLS e criteri di accesso dedicati.',
    emailTitle: '4. Invio email transazionali',
    emailText:
      'Le conferme via email sono inviate tramite il provider Resend esclusivamente per la gestione della tua prenotazione.',
    retentionTitle: '5. Periodo di conservazione',
    retentionText:
      'I dati sono conservati per il tempo necessario all’erogazione del servizio (decisione riservata al proprietario).',
    deletionTitle: '6. Richiesta di cancellazione',
    deletionText:
      'Puoi richiedere la cancellazione totale dei tuoi dati in qualsiasi momento inviando un’email a submarinatrips@gmail.com.',
    backHome: 'Torna alla Home',
  },
  zh: {
    title: '隐私政策',
    lastUpdated: '最后更新：2026年11月',
    intro:
      '在 Submarina Trips，我们深知个人隐私的重要性。本政策清晰说明我们为您提供包车行程时收集的信息及保护措施。',
    collectedTitle: '1. 我们收集的信息',
    collectedText:
      '我们仅收集安排私人包车接送所必需的信息：主预订人姓名、电话/WhatsApp号码、可选电子邮箱、接送日期及时间、出发地与目的地、乘车人数、行李数量及行程备注。',
    whoSeesTitle: '2. 谁会查看您的信息',
    whoSeesText:
      '您的预订信息仅供穆斯塔法车长（Captain Mostafa）及 Submarina Trips 团队用于为您安排埃及境内的接送服务。我们绝不出售或分享您的信息给任何第三方广告机构。',
    storageTitle: '3. 数据安全存储',
    storageText:
      '所有记录均安全存储在 Supabase 云数据库中，采用 TLS/SSL 加密传输以及严格的数据访问隔离权限。',
    emailTitle: '4. 行程通知邮件',
    emailText:
      '若您提供邮箱，预订确认及司机回复将通过 Resend 服务发送，仅用于该订单的服务通知。',
    retentionTitle: '5. 数据保留期限',
    retentionText:
      '数据将在提供交通服务所必需的期限内保留（该保留策略已标记为网站运营决策）。',
    deletionTitle: '6. 如何申请删除数据',
    deletionText:
      '您可以随时发送邮件至 submarinatrips@gmail.com 申请永久删除您的所有预订记录及联络信息。',
    backHome: '返回首页',
  },
}

export default function PrivacyPage() {
  const { lang } = useI18n()
  const content = PRIVACY_TEXTS[lang] || PRIVACY_TEXTS.en

  return (
    <main className="min-h-screen bg-sand/30 px-4 pt-32 pb-24 sm:px-6 overflow-x-hidden">
      <SeoHead
        title={`${content.title} · Submarina Trips`}
        description={content.intro}
        lang={lang}
        path="privacy"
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
              <Shield className="h-6 w-6" />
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
                <Database className="h-4 w-4 text-nile" />
                <span>{content.collectedTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.collectedText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Eye className="h-4 w-4 text-nile" />
                <span>{content.whoSeesTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.whoSeesText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Lock className="h-4 w-4 text-nile" />
                <span>{content.storageTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.storageText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Mail className="h-4 w-4 text-nile" />
                <span>{content.emailTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.emailText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Clock className="h-4 w-4 text-nile" />
                <span>{content.retentionTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.retentionText}
              </p>
            </section>

            <section className="rounded-2xl bg-sand/40 p-5 border border-ink/5">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Trash2 className="h-4 w-4 text-nile" />
                <span>{content.deletionTitle}</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {content.deletionText}
              </p>
            </section>
          </div>

          <div className="mt-10 pt-6 border-t border-ink/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
            <span>Submarina Trips · Luxor, Egypt</span>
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
