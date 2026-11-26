/**
 * Cloudflare Turnstile & create_booking_secure error mapping & localized user feedback.
 */

export function mapDbErrorToCode(errorMessage: string): string {
  const msg = (errorMessage || '').toLowerCase()
  if (msg.includes('in the past')) return 'past_time'
  if (msg.includes('12 months')) return 'time_too_far'
  if (msg.includes('too many requests')) return 'rate_limit'
  if (msg.includes('vehicle capacity exceeded')) return 'capacity_exceeded'
  if (msg.includes('not available')) return 'unavailable'
  if (msg.includes('passengers')) return 'invalid_passengers'
  if (msg.includes('bags')) return 'invalid_bags'
  if (msg.includes('name')) return 'invalid_name'
  if (msg.includes('phone')) return 'invalid_phone'
  if (msg.includes('email')) return 'invalid_email'
  if (msg.includes('pickup') || msg.includes('dropoff')) return 'invalid_location'
  if (msg.includes('vehicle') || msg.includes('trip type')) return 'invalid_trip'
  return 'booking_failed'
}

export function getLocalizedBookingError(code: string, lang: string): string {
  const isAr = lang === 'ar'
  switch (code) {
    case 'bot_detected':
    case 'turnstile_missing':
    case 'turnstile_failed':
    case 'turnstile_verification_failed':
      return isAr
        ? 'فشل التحقق الأمني ضد الروبوتات. يرجى إعادة المحاولة أو التواصل معنا عبر واتساب.'
        : 'Security verification failed. Please try again or reach out on WhatsApp.'
    case 'form_submitted_too_fast':
      return isAr
        ? 'تم إرسال النموذج بسرعة كبيرة. يرجى الانتظار بضع ثوانٍ وإعادة المحاولة.'
        : 'Form submitted too quickly. Please take a moment and try again.'
    case 'turnstile_load_failed':
      return isAr
        ? 'تعذر تحميل أداة التحقق الأمني. يرجى التحقق من اتصال الإنترنت أو التواصل معنا عبر واتساب.'
        : 'Could not load security verification widget. Please check your internet connection or reach out on WhatsApp.'
    case 'past_time':
      return isAr
        ? 'وقت الانطلاق لا يمكن أن يكون في الماضي.'
        : 'Pickup time cannot be in the past.'
    case 'time_too_far':
      return isAr
        ? 'لا يمكن حجز رحلة لأكثر من 12 شهراً مقدماً.'
        : 'Pickup time cannot be more than 12 months in the future.'
    case 'rate_limit':
      return isAr
        ? 'تم تجاوز الحد المسموح للطلبات. يرجى المحاولة بعد قليل أو التواصل عبر واتساب.'
        : 'Too many requests. Please try again later or contact us on WhatsApp.'
    case 'unavailable':
      return isAr
        ? 'هذا المسار أو نوع المركبة غير متوفر حالياً للحجز أونلاين. يرجى التواصل عبر واتساب.'
        : 'This route or vehicle is not available for online booking. Please contact us on WhatsApp.'
    case 'invalid_passengers':
      return isAr
        ? 'عدد الركاب يجب أن يكون بين 1 و 15 راكباً.'
        : 'Number of passengers must be between 1 and 15.'
    case 'invalid_bags':
      return isAr
        ? 'عدد الحقائب يجب أن يكون بين 0 و 15 حقيبة.'
        : 'Number of luggage bags must be between 0 and 15.'
    case 'invalid_name':
      return isAr
        ? 'يرجى إدخال اسم صحيح (بين 2 و 100 حرف).'
        : 'Please enter a valid traveler name (2-100 characters).'
    case 'invalid_phone':
      return isAr
        ? 'يرجى إدخال رقم هاتف أو واتساب صالح.'
        : 'Please enter a valid phone or WhatsApp number.'
    case 'invalid_email':
      return isAr
        ? 'صيغة البريد الإلكتروني غير صالحة.'
        : 'Please enter a valid email address.'
    case 'invalid_location':
      return isAr
        ? 'يرجى تحديد مكان الانطلاق والوصول بشكل صحيح.'
        : 'Please enter a valid pickup and dropoff location.'
    case 'invalid_trip':
      return isAr
        ? 'نوع المركبة أو الرحلة المختار غير صالح.'
        : 'The selected vehicle or trip type is invalid.'
    case 'timeout':
      return isAr
        ? 'استغرقت عملية الحجز وقتاً أطول من المتوقع. يرجى التحقق من اتصالك والمحاولة مجدداً.'
        : 'Booking request timed out. Please check your internet connection and try again.'
    default:
      return isAr
        ? 'تعذر إتمام الحجز حالياً. يرجى المحاولة مرة أخرى أو التواصل معنا عبر واتساب.'
        : 'Could not complete your booking at this moment. Please try again or contact us on WhatsApp.'
  }
}
