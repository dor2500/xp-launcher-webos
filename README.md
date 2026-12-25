![Windows XP launcher on an LG TV](docs/desktop.jpg)

<div dir="rtl">

# לאנצ'ר Windows XP לטלוויזיות LG

אפליקציה ל-webOS שהופכת את מסך האפליקציות של הטלוויזיה ל-Windows XP בעברית: אתחול, מסך "ברוך הבא", שולחן עבודה, תפריט התחל, חלונות וצלילים.

> **קובצי Windows אינם כלולים כאן.** צריך דיסק או ISO של Windows XP שלכם. סקריפט אחד מחלץ ממנו את הגרפיקה, האייקונים, הרקעים והצלילים.

## מה יש בפנים

- **אפליקציות הטלוויזיה** על שולחן העבודה, בתפריט התחל ובכונן C, עם האייקונים האמיתיים שלהן.
- **כניסות HDMI** ב"המחשב שלי", ועוצמת קול ליד השעון.
- **חלונות אמיתיים:** גרירה, מזעור, הגדלה ומעבר ביניהם, עם השלט או עם המצביע.
- **תוכניות:** שולה המוקשים, מחשבון, פנקס רשימות, הפעלה, חיפוש, מנהל המשימות, לוח הבקרה ומאפייני תצוגה עם 17 רקעים.
- **כיבוי הטלוויזיה וכיבוי המסך** מתוך "כבה את המחשב".
- **שומר מסך** אחרי 5 דקות, להגנה על מסכי OLED.

## תמונות

| | |
|---|---|
| ![תפריט התחל](docs/start.jpg) | ![חלונות](docs/windows.jpg) |
| ![לוח הבקרה](docs/control.jpg) | ![מאפייני תצוגה](docs/display.jpg) |
| ![כבה את המחשב](docs/shutdown.jpg) | ![ברוך הבא](docs/welcome.jpg) |

התמונות צולמו בדפדפן עם נתוני דוגמה. בטלוויזיה מחוברת מופיעים האייקונים האמיתיים במקום האותיות.

## התקנה

דרושים Windows,‏ Python 3,‏ [Node.js](https://nodejs.org),‏ [7-Zip](https://www.7-zip.org),‏ [ffmpeg](https://ffmpeg.org) וטלוויזיה ב[מצב מפתח](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app) שהוגדרה ב-`ares-setup-device` בשם `tv`.

</div>

```powershell
npm install -g @webos-tools/cli
pip install -r build/requirements.txt
python build/extract.py "D:\"
.\build.ps1 -Install
```

<div dir="rtl">

במקום <code dir="ltr">D:\</code> כתבו את נתיב הדיסק, תיקיית I386 או קובץ ה-ISO. בהפעלה הראשונה הטלוויזיה תבקש אישור חיבור. בלי האישור יש רשימת אפליקציות בסיסית, והכיבוי לא יעבוד.

## מקשי השלט

| מקש | פעולה |
|---|---|
| אדום | תפריט התחל |
| ירוק | מעבר בין חלונות |
| צהוב, או OK ארוך | לחיצה ימנית |
| כחול | הצגת שולחן העבודה |
| חזרה | סגירה |
| מצביע | עכבר |

## חשוב לדעת

- נבדק על OLED55C6 עם webOS 26 ודיסק XP Professional SP3 בעברית. דגמים ודיסקים אחרים לא נבדקו.
- על הטלוויזיה נבדקו התצוגה, פתיחת אפליקציות, האייקונים ועוצמת הקול. הכיבוי, מקשי הצבעים והצלילים נבדקו רק בדפדפן או מול טלוויזיה מדומה.
- זו אפליקציה, והיא לא מחליפה את מסך הבית של LG.
- webOS 26 דוחה חיבורי שליטה מכתובת 127.0.0.1, ולכן הלאנצ'ר פונה לטלוויזיה דרך כתובת הרשת שלה, באישור על המסך. עדכון של LG עלול לחסום את זה.
- אל תפיצו חבילת ipk בנויה: יש בה קבצים של Microsoft.

הפרויקט אינו קשור ל-Microsoft או ל-LG ואינו מאושר על ידן. Windows ו-Windows XP הם סימנים מסחריים של Microsoft. [תנאי שימוש](TERMS.md) · [פרטיות](PRIVACY.md)

</div>

## English

A launcher for LG webOS TVs that looks and works like (Hebrew) Windows XP: boot screen, desktop, Start menu, windows, Control Panel, Minesweeper and more. TV apps and HDMI inputs open from the desktop, Start menu and My Computer.

**No Windows files are included.** You need your own Windows XP disc or ISO; `build/extract.py` cuts the graphics, icons, wallpapers and sounds from it. Run the four commands above, then approve the connection on the TV. The interface is in Hebrew only. Tested on one TV (OLED55C6, webOS 26) with a Hebrew XP Professional SP3 disc. Do not share a built `.ipk`, because it contains Microsoft files.

| Path | |
|---|---|
| `app/` | the launcher: `tv.js` television, `shell.js` desktop, Start menu and windows, `programs.js` programs, `boot.js` boot, logon and screensaver |
| `service/` | bridge to the TV's own control socket: apps, icons, inputs, volume, power |
| `build/` | `extract.py` and `assets.py` build `app/a` from your disc; `shots.js` takes the pictures |
| `test/` | bridge and service tests |

Not affiliated with or endorsed by Microsoft or LG.
