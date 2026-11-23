# i18n Translation Audit & Review Notes

This file documents all user-facing strings audited in Phase 6 (Part A).
The owner is fluent in **Arabic** and **English**. All non-English/non-Arabic translations (`de`, `es`, `fr`, `it`, `zh`) are machine-generated tourism copy and marked below for reference.

## 1. Audited Missing UI Translations Table

| File : Line | Key | English Source | Arabic Translation | Machine Languages (`de`, `es`, `fr`, `it`, `zh`) |
|---|---|---|---|---|
| `FleetSection.tsx:98` | `fleet.emptyTitle` | Executive Fleet Showcase | أسطول سياراتنا الخاص | Marked for review |
| `FleetSection.tsx:103` | `fleet.emptyDesc` | Modern air-conditioned sedans, VIP executive cars, and spacious Toyota HiAce vans. Photos will appear here once added from the dashboard. | سيتم عرض صور أحدث سيارات الأسطول (سيدان، سيارات فاخرة، وتويوتا هايس) فور إضافتها من لوحة التحكم. | Marked for review |
| `TouristsSection.tsx:102` | `tourists.emptyTitle` | Happy Travelers Showcase | ألبوم صور واستقبالات المسافرين | Marked for review |
| `TouristsSection.tsx:107` | `tourists.emptyDesc` | Real tourist memories and terminal Meet & Greet arrival photos. Photos will appear here once added from the dashboard. | سيتم عرض صور وذكريات المسافرين الحقيقية واستقبالات المطار فور إضافتها من لوحة التحكم. | Marked for review |
| `WhatsAppButton.tsx:15` | `whatsapp.general` | Hello Submarina Trips! I'm planning a trip in Egypt and have a question. | مرحباً شركة Submarina Trips! أود الاستفسار عن رحلة في مصر. | Marked for review |
| `FleetSection.tsx:117` | `whatsapp.fleet` | Hello Submarina Trips! I would like to inquire about your fleet and vehicles. | مرحباً كابتن مصطفى! أود الاستفسار عن أسطول السيارات والمركبات المتاحة. | Marked for review |
| `TouristsSection.tsx:121` | `whatsapp.tourist` | Hello Submarina Trips! I would like to plan a private trip with you. | مرحباً كابتن مصطفى! أود التخطيط لرحلة خاصة معكم. | Marked for review |
| `TripDetailPage.tsx:241` | `tripDetail.notFoundTitle` | Trip Not Found | الرحلة غير موجودة | Marked for review |
| `TripDetailPage.tsx:242` | `tripDetail.notFoundDesc` | We could not locate this excursion or route in our catalog. | تعذر العثور على هذه الرحلة أو المسار في دليل رحلاتنا. | Marked for review |
| `TripDetailPage.tsx:244` | `tripDetail.viewAll` | View All Trips | عرض جميع الرحلات | Marked for review |
| `TripDetailPage.tsx:365` | `trips.contactForPrice` | Contact us for a price | تواصل معنا لمعرفة السعر | Marked for review |
| `TripDetailPage.tsx:586` | `tripDetail.customQuoted` | Custom Quoted Route | رحلة بطلب خاص | Marked for review |
| `TripDetailPage.tsx:588` | `tripDetail.customQuotedDesc` | Rates for this trip are quoted on request based on group size and schedule. | يتم تحديد تكلفة هذه الرحلة حسب الطلب وفقاً لحجم المجموعة والتوقيت. | Marked for review |
| `TripStatus.tsx:23` | `status.pendingTitle` | Waiting for Submarina Trips Confirmation | بانتظار تأكيد شركة Submarina Trips | Marked for review |
| `TripStatus.tsx:24` | `status.pendingDesc` | Our dispatch team and driver have received your reservation and will review it shortly. Keep this link open or bookmark it. | استلم فريق الإرسال والسائق طلب حجزك وسيتم مراجعته وتأكيده خلال لحظات. يرجى الاحتفاظ بهذا الرابط. | Marked for review |
| `TripStatus.tsx:29` | `status.approvedTitle` | Trip Confirmed by Submarina Trips | تم تأكيد رحلتك بنجاح! | Marked for review |
| `TripStatus.tsx:30` | `status.approvedDesc` | Your private ride is confirmed! Your driver will meet you at the requested pickup time and location with a personalized welcome sign. | رحلتك الخاصة مؤكدة! سيكون سائقك بانتظارك في الموعد والمكان المحددين مع لافتة ترحيبية باسمك. | Marked for review |
| `TripStatus.tsx:35` | `status.rejectedTitle` | Submarina Trips Is Fully Booked | نعتذر، الأسطول محجوز بالكامل | Marked for review |
| `TripStatus.tsx:36` | `status.rejectedDesc` | Unfortunately, our fleet is fully booked or unable to take this specific route at this time. | للأسف أسطول سياراتنا محجوز بالكامل أو يتعذر تسيير هذا المسار حالياً. | Marked for review |
| `TripStatus.tsx:41` | `status.cancelledTitle` | Trip Was Cancelled | تم إلغاء الحجز | Marked for review |
| `TripStatus.tsx:42` | `status.cancelledDesc` | This booking has been cancelled. | تم إلغاء طلب الحجز هذا بناءً على طلبك. | Marked for review |
| `TripStatus.tsx:128` | `status.notFoundTitle` | Trip Not Found | لم يتم العثور على الرحلة | Marked for review |
| `TripStatus.tsx:130` | `status.notFoundDesc` | We could not find a booking matching this link. Please double-check the URL from your confirmation. | تعذر العثور على أي حجز مطابق لهذا الرابط. يرجى التأكد من الرابط الموجود في رسالة التأكيد. | Marked for review |
| `TripStatus.tsx:133` | `status.backHome` | Back to Home | العودة للرئيسية | Marked for review |
| `TripStatus.tsx:155` | `status.confirmedCashPrice` | Confirmed Cash Price | السعر النقدي المؤكد | Marked for review |
| `TripStatus.tsx:157` | `status.estimatedCashPrice` | Estimated Cash Price | السعر النقدي التقديري | Marked for review |
| `TripStatus.tsx:158` | `status.toBeConfirmed` | To be confirmed | بانتظار التأكيد | Marked for review |
| `TripStatus.tsx:198` | `status.dispatchMessage` | Message from Submarina Trips: | رسالة من فريق Submarina Trips: | Marked for review |
| `TripStatus.tsx:208` | `status.pickup` | Pickup | مكان الانطلاق | Marked for review |
| `TripStatus.tsx:217` | `status.dropoff` | Dropoff | وجهة الوصول | Marked for review |
| `TripStatus.tsx:226` | `status.pickupTime` | Pickup Time | موعد الانطلاق | Marked for review |
| `TripStatus.tsx:246` | `status.travelers` | Travelers | المسافرون | Marked for review |
| `TripStatus.tsx:248` | `status.passengers` | Passengers | ركاب | Marked for review |
| `TripStatus.tsx:255` | `status.vehicleAndTrip` | Vehicle & Trip | المركبة والمسار | Marked for review |
| `TripStatus.tsx:265` | `status.specialRequests` | Special Requests | ملاحظات وطلبات خاصة | Marked for review |
| `TripStatus.tsx:287` | `status.cashNotice` | All rates in USD. You pay directly in cash in USD at drop-off. | جميع الأسعار بالدولار الأمريكي، ويتم الدفع نقداً عند الوصول. | Marked for review |
| `TripStatus.tsx:291` | `status.payCashAtDropoff` | 💵 Pay Cash USD at Dropoff | 💵 الدفع نقداً بالدولار عند الوصول | Marked for review |
| `TripStatus.tsx:306` | `status.chatWhatsApp` | Chat with Submarina Trips on WhatsApp | تحدث مع كابتن مصطفى عبر واتساب | Marked for review |
| `TripStatus.tsx:316` | `status.saveTripLink` | Save Trip Link | نسخ رابط الرحلة | Marked for review |
| `TripStatus.tsx:316` | `status.linkCopied` | Link Copied! | تم نسخ الرابط! | Marked for review |
| `TripStatus.tsx:329` | `status.cancelReservation` | Cancel this reservation | إلغاء هذا الحجز | Marked for review |
| `TripStatus.tsx:329` | `status.cancelling` | Cancelling trip… | جارٍ الإلغاء... | Marked for review |
| `TripStatus.tsx:99` | `status.confirmCancelPrompt` | Are you sure you want to cancel this booking? | هل أنت متأكد من رغبتك في إلغاء هذا الحجز؟ | Marked for review |
| `UserDashboard.tsx:155` | `dashboard.hubBadge` | Traveler Hub | بوابة المسافرين | Marked for review |
| `UserDashboard.tsx:179` | `dashboard.editProfile` | Edit Profile | تعديل الملف الشخصي | Marked for review |
| `UserDashboard.tsx:187` | `dashboard.bookTrip` | Book Trip | حجز رحلة جديدة | Marked for review |
| `UserDashboard.tsx:193` | `dashboard.logOut` | Log Out | تسجيل الخروج | Marked for review |
| `UserDashboard.tsx:203` | `dashboard.loading` | Loading reservations… | جارٍ تحميل الحجوزات... | Marked for review |
| `UserDashboard.tsx:207` | `dashboard.noBookings` | No bookings yet | لا توجد حجوزات حتى الآن | Marked for review |
| `UserDashboard.tsx:209` | `dashboard.noBookingsSub` | Ready to explore Luxor, Aswan, the Red Sea, or Cairo? Request your first trip with Submarina Trips now. | هل أنت مستعد لاكتشاف الأقصر وأسوان والبحر الأحمر والقاهرة؟ احجز رحلتك الأولى معنا الآن. | Marked for review |
| `UserDashboard.tsx:212` | `dashboard.browseTrips` | Browse Popular Trips | استعرض الرحلات المتاحة | Marked for review |
| `UserDashboard.tsx:382` | `dashboard.modalTitle` | Edit Traveler Profile | تعديل الملف الشخصي | Marked for review |
| `UserDashboard.tsx:383` | `dashboard.modalSub` | Update your photo and contact info | حدّث صورتك وبيانات التواصل | Marked for review |
| `UserDashboard.tsx:411` | `dashboard.avatarLabel` | Profile Picture / Avatar | الصورة الشخصية | Marked for review |
| `UserDashboard.tsx:419` | `dashboard.fullNameLabel` | Full Name / Username | الاسم بالكامل | Marked for review |
| `UserDashboard.tsx:433` | `dashboard.phoneLabel` | WhatsApp / Phone Number | رقم الواتساب أو الهاتف | Marked for review |
| `UserDashboard.tsx:443` | `dashboard.phoneHint` | Used by Submarina Trips dispatch to message you trip status updates. | يستخدم لإرسال تحديثات حالة الحجز وموقع السائق عبر واتساب. | Marked for review |
| `UserDashboard.tsx:453` | `dashboard.cancel` | Cancel | إلغاء | Marked for review |
| `UserDashboard.tsx:460` | `dashboard.save` | Save Profile | حفظ التعديلات | Marked for review |
| `UserDashboard.tsx:460` | `dashboard.saving` | Saving Changes… | جارٍ الحفظ... | Marked for review |
| `TouristAuth.tsx:53` | `auth.accountCreated` | Account created! Please check your email to confirm, or you can sign in right now. | تم إنشاء الحساب بنجاح! يمكنك تسجيل الدخول الآن أو مراجعة بريدك للتأكيد. | Marked for review |
| `TouristAuth.tsx:87` | `auth.backHome` | Back to Submarina Trips | العودة إلى سوبمارينا تريبس | Marked for review |
| `TouristAuth.tsx:97` | `auth.portalHeading` | Account Login | تسجيل الدخول | Marked for review |
| `TouristAuth.tsx:98` | `auth.portalSub` | Submarina Trips Public & Dispatch Portal | بوابة عملاء وسائقي Submarina Trips | Marked for review |
| `TouristAuth.tsx:116` | `auth.signInTab` | Sign In | تسجيل الدخول | Marked for review |
| `TouristAuth.tsx:130` | `auth.createAccountTab` | Create Account | إنشاء حساب جديد | Marked for review |
| `TouristAuth.tsx:150` | `auth.fullName` | Full Name | الاسم بالكامل | Marked for review |
| `TouristAuth.tsx:167` | `auth.email` | Email Address | البريد الإلكتروني | Marked for review |
| `TouristAuth.tsx:183` | `auth.password` | Password | كلمة المرور | Marked for review |
| `TouristAuth.tsx:203` | `auth.signInBtn` | Sign In to Account | الدخول إلى الحساب | Marked for review |
| `TouristAuth.tsx:203` | `auth.createBtn` | Create Traveler Account | إنشاء حساب مسافر | Marked for review |
| `TouristAuth.tsx:203` | `auth.pleaseWait` | Please wait… | يرجى الانتظار... | Marked for review |
| `TouristAuth.tsx:210` | `auth.benefitsTitle` | Account Benefits | مميزات الحساب | Marked for review |
| `TouristAuth.tsx:215` | `auth.b1` | Instant trip status & driver confirmation | متابعة لحظية لحالة الرحلة وتأكيد السائق | Marked for review |
| `TouristAuth.tsx:219` | `auth.b2` | Automatic linking for all bookings | ربط تلقائي لجميع حجوزاتك في مكان واحد | Marked for review |
| `TouristAuth.tsx:223` | `auth.b3` | Authorized driver accounts access Admin Console automatically | وصول فوري للوحة تحكم السائقين المعتمدين | Marked for review |
| `Footer.tsx:127` | `footer.privacy` | Privacy Policy | سياسة الخصوصية | Marked for review |
| `Footer.tsx:131` | `footer.terms` | Terms of Service | شروط الخدمة | Marked for review |
| `ReviewsSection.tsx:415` | `reviews.routeTaken` | Route Taken | الرحلة أو المزار | Marked for review |
| `ReviewsSection.tsx:446` | `reviews.cancel` | Cancel | إلغاء | Marked for review |
| `ReviewsSection.tsx:242` | `reviews.refreshing` | Reviews are momentarily refreshing... | التقييمات غير متوفرة حالياً وتتحدث لحظياً | Marked for review |
| `ReviewsSection.tsx:245` | `reviews.refreshingSub` | We are momentarily updating traveler feedback. Please check back in a few moments. | يتم تحديث قائمة التقييمات حالياً، يرجى المحاولة بعد قليل. | Marked for review |
| `Navbar.tsx:340` | `nav.chooseLanguage` | Choose Language | اختر لغة الموقع | Marked for review |
| `BookingForm.tsx:271` | `booking.errPickup` | Please enter a pickup location. | يرجى إدخال مكان الانطلاق. | Marked for review |
| `BookingForm.tsx:272` | `booking.errDropoff` | Please enter a dropoff destination. | يرجى إدخال وجهة الوصول. | Marked for review |
| `BookingForm.tsx:273` | `booking.errWhen` | Please choose a pickup date and time. | يرجى اختيار تاريخ وتوقيت الانطلاق. | Marked for review |
| `BookingForm.tsx:275` | `booking.errPast` | Pickup date and time cannot be in the past. | موعد الانطلاق لا يمكن أن يكون في الماضي. | Marked for review |
| `BookingForm.tsx:278` | `booking.errPassengers` | Travelers must be between 1 and 15. | عدد الركاب يجب أن يكون بين 1 و 15 راكباً. | Marked for review |
| `BookingForm.tsx:281` | `booking.errBags` | Luggage bags must be between 0 and 15. | عدد الحقائب يجب أن يكون بين 0 و 15 حقيبة. | Marked for review |
| `BookingForm.tsx:300` | `booking.errName` | Please enter the lead traveler full name. | يرجى إدخال اسم المسافر الرئيسي بالكامل. | Marked for review |
| `BookingForm.tsx:304` | `booking.errPhone` | Please enter a valid WhatsApp or phone number. | يرجى إدخال رقم هاتف أو واتساب صالح. | Marked for review |
| `BookingForm.tsx:312` | `booking.errUnavailable` | This route is not available for online booking. Please contact us on WhatsApp. | هذا المسار غير متاح للحجز أونلاين حالياً. يرجى التواصل معنا عبر واتساب. | Marked for review |
| `BookingForm.tsx:432` | `booking.pricesUnavailable` | Prices are temporarily unavailable, please contact us on WhatsApp | الأسعار غير متوفرة حالياً، يرجى التواصل معنا عبر واتساب | Marked for review |
| `BookingForm.tsx:437` | `booking.pricesUnavailableSub` | Online pricing is momentarily refreshing. Please reach out directly on WhatsApp to get instant pricing and confirm your reservation. | يتم تحديث الأسعار أونلاين في هذه اللحظات. يرجى التواصل مباشرة عبر واتساب للحصول على السعر الفوري وتأكيد الحجز. | Marked for review |
| `BookingForm.tsx:450` | `booking.chatWhatsApp` | Chat on WhatsApp | تواصل عبر واتساب | Marked for review |
