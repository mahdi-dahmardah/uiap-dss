# رابط آموزشی UIAP-DSS

این رابط سه سناریوی یکپارچه و نمونه‌های جداگانهٔ هر ده ماژول را با کد و
دادهٔ همین ریپوزیتوری اجرا می‌کند. برای دیدن هدف پروژه، دیاگرام‌ها و نقش
گروپ پنجم، [راهنمای تشریح پروژه](../docs/PROJECT_WALKTHROUGH_FA.md) را ببینید.

## دریافت برانچ

```bash
git clone --branch codex/uiap-team-demo --single-branch https://github.com/mahdi-dahmardah/uiap-dss.git
cd uiap-dss
```

برای اجرای نمونه‌ها به Python 3.11 یا بالاتر نیاز است. دستورهای زیر را از
پوشهٔ اصلی پروژه اجرا کنید.

### لینوکس و مک

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m learning_ui.server
```

### ویندوز، PowerShell

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m learning_ui.server
```

نشانی [اجرای کل سیستم](http://127.0.0.1:8765/#group-0) را باز کنید. برای انتخاب
نمونهٔ یک ماژول، از فهرست گروپ‌ها استفاده کنید. در [درس گروپ پنجم](http://127.0.0.1:8765/#group-5)
می‌توانید نتیجهٔ رزرو را انتخاب کنید و پیش‌شرط و اثر هر اقدام را ببینید.

در [تمرین تعاملی صنف](http://127.0.0.1:8765/workshop) یک صنف را انتخاب کنید و
خرابی پروژکتور یا بسته‌شدن اتاق را شبیه‌سازی کنید. بعد از هر قدم، وضعیت صنف،
وسایل و اتاق را ببینید. در «تنظیم نتیجه و پشتیبان» می‌توانید تأیید قطعی (BFS)
یا نتیجهٔ نامطمئن (AND–OR) را امتحان کنید. جزوهٔ چاپی پشتیبانِ تمرین پروژکتور است.

برای بررسی API ماژول ۵، فایل [مجموعهٔ Postman](postman/module-5.postman_collection.json)
را وارد Postman کنید. متغیر `baseUrl` باید با نشانی سرور محلی برابر باشد؛
مثلاً `http://127.0.0.1:8765`. مجموعه را با Runner در Postman یا با Newman اجرا کنید:

```sh
npx --yes newman@6.2.1 run learning_ui/postman/module-5.postman_collection.json --env-var baseUrl=http://127.0.0.1:8765
```

رابط روی کمپیوتر خود شما اجرا می‌شود. ترمینال را هنگام استفاده باز نگه دارید.
برای توقف `Ctrl+C` بزنید. اگر درگاه پیش‌فرض درگیر است، در پایان دستور اجرا
`--port 8766` را اضافه کنید و نشانی‌ای را که در ترمینال چاپ می‌شود باز کنید.
