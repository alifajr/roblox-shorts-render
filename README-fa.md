# رندر ابری شورت‌های روبلاکس (GitHub Actions)

این پکیج روی سرورهای ویندوزی رایگان گیت‌هاب رندر می‌گیرد تا لپ‌تاپ درگیر نشود.
داخلش **۱۲ شورت آماده** است: SleepLawShort (نمونه)، FlowersInHerHairShort و ۱۰ شورت جدید
(ShorterLawShort، MidnightCoinsShort، ShadowLawShort، MomsLampShort، SharedDreamsShort،
DoctorNeverSleptShort، ColorBanShort، BottledVoicesShort، FiveNeighborsShort، LanternLawShort)
به‌علاوهٔ شورت‌های آمادهٔ خود کیت (AuraLawShort، PartyLawShort، OneDollarLawShort، SmileLawShort).

## راه‌اندازی (فقط یک بار)

۱. در سایت github.com با اکانت اصلی‌ات وارد شو.
۲. برنامه **GitHub Desktop** را از desktop.github.com دانلود و نصب کن و داخلش وارد شو.
۳. این پکیج را از حالت زیپ خارج کن و پوشه‌اش را یک جای ثابت بگذار (مثلاً Desktop).
۴. در GitHub Desktop از منوی File گزینه **Add local repository** را بزن و پوشه پکیج را انتخاب کن.
   - اگر گفت «این پوشه ریپو نیست»، روی **create a repository** کلیک کن و Create را بزن.
۵. دکمه **Publish repository** را بزن. تیک Private فعال باشد. Publish.

## گرفتن رندر (هر بار)

۱. در سایت گیت‌هاب وارد ریپو شو و تب **Actions** را باز کن.
۲. از سمت چپ **Render Roblox Short** را انتخاب کن و دکمه **Run workflow** را بزن.
۳. اسم شورت را انتخاب کن و تعداد تکه‌ها (**chunks**) را بگذار روی **۳** — ویدیو سه تکه می‌شود
   و سه سرور هم‌زمان رندرش می‌گیرند، بعد خودکار به هم چسبانده می‌شود. (۱ یعنی رندر معمولی تک‌سروره.)
۴. صبر کن تا تیک سبز شود. روی همان اجرا کلیک کن و از بخش **Artifacts** پایین صفحه، فایل ویدیو را دانلود کن.

## نکته‌ها

- هر رندر از سهمیه رایگان ماهانه (۲۰۰۰ دقیقه برای ریپوهای خصوصی) کم می‌کند؛ رندر سه‌تکه‌ای
  روی سه سرور موازی انجام می‌شود ولی مجموع دقیقه‌اش تقریباً همان است — زمان انتظارت حدود یک‌سوم می‌شود.
- فایل ویدیو در Artifacts فقط ۷ روز می‌ماند؛ همان موقع دانلودش کن.
- برای شورت‌های بعدی کافی است فایل‌های جدید را داخل همین پوشه کپی کنی و در GitHub Desktop
  دکمه **Commit** و بعد **Push** را بزنی؛ بقیه‌اش همان مراحل رندر است.
