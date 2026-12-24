# عقد الربط بين واجهة Be Mesh والخلفية

هذه وثيقة مرجعية لواجهة التصميم فقط؛ لا تتضمن الشيفرة الخلفية.

## نقاط الدخول

- `POST /cgi-bin/be-mesh-auth`
  - تسجيل الدخول: `{ "action": "login", "password": "..." }`
  - تغيير كلمة المرور: `{ "action": "change-password", "token": "...", "current_password": "...", "new_password": "...", "confirm_password": "..." }`
  - الرد الناجح للدخول يحتوي `{ "ok": true, "token": "...", "username": "root" }`.

- `POST /cgi-bin/be-mesh-api`
  - جميع الطلبات تتضمن `action` و`token`.
  - `status` يعيد بيانات حالة الراوتر.
  - `exec` يستدعي فقط مسارات المساعدين المسموح بها، مع `params` و`write`.
  - `logout` ينهي جلسة الإدارة.
  - `download-backup` و`download-support` يقدمان ملفات RAM بعد التحقق من الجلسة.

- `GET /cgi-bin/be-mesh-status` ليس نقطة عامة؛ لا تطلبه الواجهة مباشرة. قراءة الحالة تمر عبر API المصادق.

## قواعد ضرورية

- استخدم `credentials: 'same-origin'` و`cache: 'no-store'` في طلبات API.
- لا تحفظ كلمة المرور أو رمز الجلسة في localStorage أو sessionStorage؛ الرمز الحالي يحتفظ به في ذاكرة JavaScript فقط.
- لا تنشئ طلبات مباشرة إلى `/ubus` من المتصفح.
- لا ترسل أوامر shell حرة ولا تسمح للواجهة باختيار مسارات تنفيذ غير allowlisted.
- لا تغيّر بنية JSON أو أسماء الحقول/الأفعال دون تحديث الطرف الخلفي واختباره.
- الخلفية تقبل HTTP وHTTPS، وتتحقق من تطابق Origin مع المخطط والمضيف الحاليين. لا تتخط هذا الفحص.
- HTTP غير مشفر، لذلك يجب عدم تسجيل الدخول فوق شبكة مفتوحة أو غير موثوقة.

## أمثلة طلبات الواجهة الحالية

```js
fetch('/cgi-bin/be-mesh-auth', {
  method: 'POST',
  credentials: 'same-origin',
  cache: 'no-store',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({action: 'login', password})
});

fetch('/cgi-bin/be-mesh-api', {
  method: 'POST',
  credentials: 'same-origin',
  cache: 'no-store',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({action, token, ...payload})
});
```
