## قواعد العمل الإلزامية للوكيل (Agent Rules)

1. **البناء السحابي فقط:** يُمنع منعاً باتاً تشغيل `gradle` أو `npm` محلياً داخل Termux؛ كل البناء والاختبار يتم حصراً في GitHub Actions عبر أمر `gradle assembleDebug` (بدون `./gradlew`).
2. **المراقبة وقراءة السجلات:** يُمنع استخدام `webfetch` لصفحات GitHub؛ استخدم حصراً `gh run watch` و `gh run view --log-failed` عبر Termux.
3. **المستشار الهندسي الذكي (`ask-architect`):** قبل البدء في أي ميزة معقدة، أو عند فشل البناء مرتين متتاليتين، نفّذ في Termux:
   `source ~/.bashrc && ask-architect "اكتب سؤالك أو سجل الخطأ المختصر هنا (مع الإشارة إلى أن المشروع مبني على قالب android-cloud-starter: Java MainActivity + assets/ + gradle assembleDebug)"`
4. **الاختبار البصري الذاتي:** بعد أي تعديل على الواجهة في `app/src/main/assets/`، راقب نجاح البناء وحمّل `visual-test-screenshots` واعرض `starter-preview.png` عبر `show_image`.

## محرك FouadEngine.js (`app/src/main/assets/js/FouadEngine.js`)

محرك خفيف (2D/3D) يُستخدم داخل WebView.

### الوضع 2D (`mode: '2d'`)
- **`onUpdate(t, joystick)`** — حلقة تحديث (requestAnimationFrame) تُستدعى كل إطار مع الوقت وحالة عصا التحكم.
- **`addBox2D(x, y, w, h, opts)`** — إضافة صندوق 2D (فيزياء/تصادم): vx, vy, mass, restitution.
- **`this.joystick`** — عصا تحكم لمسية تلقائية (x, y, active) تُنشأ تلقائياً.

### الوضع 3D (`mode: '3d'`)
- **`setupStudio3D()`** — تجهيز المشهد (Scene/Camera/Renderer) بإضاءة محيطية قوية `AmbientLight(0xffffff, 1.8)` + أمامية ناعمة + أرضية استوديو مفتوحة.
- **`loadVRM(url)`** — تحميل نموذج VRM، إصلاح خامات `MToon` (`SRGBColorSpace`)، وتنزيل الذراعين لأسفل (Idle Pose) لمنع T-Pose.

### قواعد العمل السحابي
- البناء: `gradle assembleDebug` (بدون `./gradlew`).
- حظر استخدام `webfetch` لصفحات GitHub.
- استخدم `ask-architect` عند الحاجة (ميزة معقدة / فشل البناء مرتين).
