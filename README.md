## قواعد العمل الإلز обязатель للوكيل (Agent Rules)

1. **البناء السحابي فقط:** يُمنع منعاً باتاً تشغيل `gradle` أو `npm` محلياً داخل Termux؛ كل البناء والاختبار يتم حصراً في GitHub Actions عبر أمر `gradle assembleDebug` (بدون `./gradlew`).
2. **المراقبة وقراءة السجلات:** يُمنع استخدام `webfetch` لصفحات GitHub؛ استخدم حصراً `gh run watch` و `gh run view --log-failed` عبر Termux.
3. **المستشار الهندسي الذكي (`ask-architect`):** قبل البدء في أي ميزة معقدة، أو عند فشل البناء مرتين متتاليتين، نفّذ في Termux:
   `source ~/.bashrc && ask-architect "اكتب سؤالك أو سجل الخطأ المختصر هنا (مع الإشارة إلى أن المشروع مبني على قالب android-cloud-starter: Java MainActivity + assets/ + gradle assembleDebug)"`
4. **الاختبار البصري الذاتي:** بعد أي تعديل على الواجهة في `app/src/main/assets/`، راقب نجاح البناء وحمّل `visual-test-screenshots` واعرض `starter-preview.png` عبر `show_image`.
