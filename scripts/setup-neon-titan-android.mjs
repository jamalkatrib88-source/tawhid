import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.env.CAPACITOR_ROOT_DIR || process.cwd();
const ANDROID_APP = path.join(ROOT, 'android', 'app');
const MAIN_DIR = path.join(ANDROID_APP, 'src', 'main');
const JAVA_PKG_DIR = path.join(MAIN_DIR, 'java', 'com', 'tawhid', 'exams');
const RES_DIR = path.join(MAIN_DIR, 'res');
const DRAWABLE_DIR = path.join(RES_DIR, 'drawable');
const LAYOUT_DIR = path.join(RES_DIR, 'layout');
const XML_DIR = path.join(RES_DIR, 'xml');
const VALUES_DIR = path.join(RES_DIR, 'values');
const MANIFEST_PATH = path.join(MAIN_DIR, 'AndroidManifest.xml');

if (!fs.existsSync(MAIN_DIR)) {
  console.log('[NEON TITAN v4.0] android/ not present yet — skipping native injection.');
  process.exit(0);
}

for (const d of [JAVA_PKG_DIR, DRAWABLE_DIR, LAYOUT_DIR, XML_DIR, VALUES_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

// 1. Copy all 20 Islamic-educational 3D icons into res/drawable/tawhid_icon_01.png .. tawhid_icon_20.png
const ICON_SRC_DIR = path.join(ROOT, 'public', 'launcher-icons');
const ICON_ENTRIES = [
  ['01', '01_hilal_mushaf_gold.png', 'AliasIcon01'],
  ['02', '02_hilal_mushaf_emerald.png', 'AliasIcon02'],
  ['03', '03_hilal_mushaf_obsidian.png', 'AliasIcon03'],
  ['04', '04_hilal_mushaf_cobalt.png', 'AliasIcon04'],
  ['05', '05_dome_minaret_gold.png', 'AliasIcon05'],
  ['06', '06_dome_minaret_emerald.png', 'AliasIcon06'],
  ['07', '07_dome_minaret_teal.png', 'AliasIcon07'],
  ['08', '08_dome_minaret_crimson.png', 'AliasIcon08'],
  ['09', '09_qalam_book_gold.png', 'AliasIcon09'],
  ['10', '10_qalam_book_navy.png', 'AliasIcon10'],
  ['11', '11_qalam_book_olive.png', 'AliasIcon11'],
  ['12', '12_qalam_book_plum.png', 'AliasIcon12'],
  ['13', '13_arch_lantern_gold.png', 'AliasIcon13'],
  ['14', '14_arch_lantern_emerald.png', 'AliasIcon14'],
  ['15', '15_arch_lantern_sky.png', 'AliasIcon15'],
  ['16', '16_arch_lantern_ruby.png', 'AliasIcon16'],
  ['17', '17_scroll_hilal_gold.png', 'AliasIcon17'],
  ['18', '18_scroll_hilal_emerald.png', 'AliasIcon18'],
  ['19', '19_mizan_wisdom_gold.png', 'AliasIcon19'],
  ['20', '20_mizan_wisdom_teal.png', 'AliasIcon20']
];

const fallbackIcon = path.join(ROOT, 'assets', 'icon-512.png');
let copiedIcons = 0;
for (const [num, file] of ICON_ENTRIES) {
  const src = fs.existsSync(path.join(ICON_SRC_DIR, file)) ? path.join(ICON_SRC_DIR, file) : fallbackIcon;
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(DRAWABLE_DIR, 'tawhid_icon_' + num + '.png'));
    copiedIcons++;
  }
}

// 2. Write Widget Drawable Backgrounds (safe XML shapes, 0 missing refs)
fs.writeFileSync(path.join(DRAWABLE_DIR, 'ic_stat_tawhid.xml'), `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M12,2L4,5v6c0,5.55 3.84,10.74 8,12c4.16,-1.26 8,-6.45 8,-12V5L12,2zM10.5,15.5l-3,-3l1.41,-1.41l1.59,1.58l4.59,-4.59L16.5,9.5l-6,6z" />
</vector>
`, 'utf8');

fs.writeFileSync(path.join(DRAWABLE_DIR, 'widget_bg_light.xml'), `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#FFFDF8" />
    <stroke android:width="1.5dp" android:color="#C6973F" />
    <corners android:radius="20dp" />
</shape>
`, 'utf8');

fs.writeFileSync(path.join(DRAWABLE_DIR, 'widget_bg_dark.xml'), `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:startColor="#13203B" android:endColor="#081022" android:angle="315" />
    <stroke android:width="1.5dp" android:color="#F5C451" />
    <corners android:radius="20dp" />
</shape>
`, 'utf8');

fs.writeFileSync(path.join(DRAWABLE_DIR, 'widget_bg_transparent.xml'), `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#88091124" />
    <corners android:radius="20dp" />
    <stroke android:width="1.5dp" android:color="#88F5C451" />
</shape>
`, 'utf8');


fs.writeFileSync(path.join(DRAWABLE_DIR, 'widget_btn_gold.xml'), `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#B45309" />
    <corners android:radius="12dp" />
</shape>
`, 'utf8');

fs.writeFileSync(path.join(DRAWABLE_DIR, 'widget_btn_dark.xml'), `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#1E3A5F" />
    <stroke android:width="1dp" android:color="#38BDF8" />
    <corners android:radius="12dp" />
</shape>
`, 'utf8');

// 3. Write 3 Android Home Screen Widget Layouts (Compact, Medium, Dark)
fs.writeFileSync(path.join(LAYOUT_DIR, 'widget_tawhid_compact.xml'), `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/w_root_compact"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_light"
    android:orientation="vertical"
    android:padding="12dp"
    android:gravity="center_vertical">

    <TextView
        android:id="@+id/w_c_title"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:text="مدرسة التوحيد"
        android:textColor="#5C3D0E"
        android:textSize="14sp"
        android:textStyle="bold"
        android:gravity="end"
        android:maxLines="1" />

    <TextView
        android:id="@+id/w_c_stats"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:text="0 اختبار • 0 نتيجة • 0%"
        android:textColor="#1F2937"
        android:textSize="12sp"
        android:gravity="end"
        android:maxLines="1" />

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="8dp"
        android:orientation="horizontal">

        <Button
            android:id="@+id/w_c_btn_exams"
            android:layout_width="0dp"
            android:layout_height="34dp"
            android:layout_weight="1"
            android:background="@drawable/widget_btn_gold"
            android:text="الاختبارات"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />

        <Button
            android:id="@+id/w_c_btn_studio"
            android:layout_width="0dp"
            android:layout_height="34dp"
            android:layout_weight="1"
            android:layout_marginStart="6dp"
            android:background="@drawable/widget_btn_dark"
            android:text="البطاقات"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />
    </LinearLayout>
</LinearLayout>
`, 'utf8');

fs.writeFileSync(path.join(LAYOUT_DIR, 'widget_tawhid_medium.xml'), `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/w_root_medium"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_light"
    android:orientation="vertical"
    android:padding="14dp">

    <TextView
        android:id="@+id/w_m_title"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:text="مدرسة التوحيد 2027"
        android:textColor="#5C3D0E"
        android:textSize="15sp"
        android:textStyle="bold"
        android:gravity="end"
        android:maxLines="1" />

    <TextView
        android:id="@+id/w_m_stats"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:text="الاختبارات: 0 • النتائج: 0 • المتوسط: 0%"
        android:textColor="#1F2937"
        android:textSize="12sp"
        android:textStyle="bold"
        android:gravity="end"
        android:maxLines="1" />

    <TextView
        android:id="@+id/w_m_top"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="3dp"
        android:text="المتصدّر: جاهز للمزامنة"
        android:textColor="#065F46"
        android:textSize="11sp"
        android:gravity="end"
        android:maxLines="1" />

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="10dp"
        android:orientation="horizontal">

        <Button
            android:id="@+id/w_m_btn_exams"
            android:layout_width="0dp"
            android:layout_height="36dp"
            android:layout_weight="1"
            android:background="@drawable/widget_btn_gold"
            android:text="اختبار"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />

        <Button
            android:id="@+id/w_m_btn_studio"
            android:layout_width="0dp"
            android:layout_height="36dp"
            android:layout_weight="1"
            android:layout_marginStart="5dp"
            android:background="@drawable/widget_btn_dark"
            android:text="بطاقات"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />

        <Button
            android:id="@+id/w_m_btn_results"
            android:layout_width="0dp"
            android:layout_height="36dp"
            android:layout_weight="1"
            android:layout_marginStart="5dp"
            android:background="@drawable/widget_btn_dark"
            android:text="النتائج"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />

        <Button
            android:id="@+id/w_m_btn_settings"
            android:layout_width="0dp"
            android:layout_height="36dp"
            android:layout_weight="1"
            android:layout_marginStart="5dp"
            android:background="@drawable/widget_btn_gold"
            android:text="التحكم"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />
    </LinearLayout>
</LinearLayout>
`, 'utf8');

fs.writeFileSync(path.join(LAYOUT_DIR, 'widget_tawhid_dark.xml'), `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/w_root_dark"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_dark"
    android:orientation="vertical"
    android:padding="14dp">

    <TextView
        android:id="@+id/w_d_title"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:text="مدرسة التوحيد • الوضع الليلي"
        android:textColor="#FDE68A"
        android:textSize="15sp"
        android:textStyle="bold"
        android:gravity="end"
        android:maxLines="1" />

    <TextView
        android:id="@+id/w_d_stats"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:text="الاختبارات: 0 • النتائج: 0 • المتوسط: 0%"
        android:textColor="#F8FAFC"
        android:textSize="12sp"
        android:textStyle="bold"
        android:gravity="end"
        android:maxLines="1" />

    <TextView
        android:id="@+id/w_d_top"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="3dp"
        android:text="المتصدّر: جاهز للمزامنة"
        android:textColor="#7DD3FC"
        android:textSize="11sp"
        android:gravity="end"
        android:maxLines="1" />

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="10dp"
        android:orientation="horizontal">

        <Button
            android:id="@+id/w_d_btn_exams"
            android:layout_width="0dp"
            android:layout_height="36dp"
            android:layout_weight="1"
            android:background="@drawable/widget_btn_gold"
            android:text="الاختبارات"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />

        <Button
            android:id="@+id/w_d_btn_studio"
            android:layout_width="0dp"
            android:layout_height="36dp"
            android:layout_weight="1"
            android:layout_marginStart="6dp"
            android:background="@drawable/widget_btn_dark"
            android:text="البطاقات"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />

        <Button
            android:id="@+id/w_d_btn_results"
            android:layout_width="0dp"
            android:layout_height="36dp"
            android:layout_weight="1"
            android:layout_marginStart="6dp"
            android:background="@drawable/widget_btn_dark"
            android:text="النتائج"
            android:textColor="#FFFFFF"
            android:textSize="11sp"
            android:padding="0dp" />
    </LinearLayout>
</LinearLayout>
`, 'utf8');

// 4. Write 3 AppWidget Provider Info XMLs
fs.writeFileSync(path.join(XML_DIR, 'widget_info_compact.xml'), `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="140dp"
    android:minHeight="80dp"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_tawhid_compact"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`, 'utf8');

fs.writeFileSync(path.join(XML_DIR, 'widget_info_medium.xml'), `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_tawhid_medium"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`, 'utf8');

fs.writeFileSync(path.join(XML_DIR, 'widget_info_dark.xml'), `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_tawhid_dark"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`, 'utf8');

fs.writeFileSync(path.join(LAYOUT_DIR, 'widget_tawhid_light.xml'), `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/w_root_light"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_light"
    android:orientation="vertical"
    android:padding="12dp"
    android:layoutDirection="rtl">

    <TextView
        android:id="@+id/w_l_title"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:text="مدرسة التوحيد 2027"
        android:textColor="#1E293B"
        android:textSize="14sp"
        android:textStyle="bold"
        android:maxLines="1"
        android:ellipsize="end" />

    <TextView
        android:id="@+id/w_l_stats"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:text="الاختبارات: 0 • النتائج: 0 • المتوسط: 0%"
        android:textColor="#475569"
        android:textSize="12sp"
        android:maxLines="1" />

    <TextView
        android:id="@+id/w_l_top"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="3dp"
        android:text="جاهز للمتابعة اليومية"
        android:textColor="#B45309"
        android:textSize="11sp"
        android:textStyle="bold"
        android:maxLines="1" />
</LinearLayout>
`, 'utf8');

fs.writeFileSync(path.join(LAYOUT_DIR, 'widget_tawhid_transparent.xml'), `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/w_root_trans"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_transparent"
    android:orientation="vertical"
    android:padding="12dp"
    android:layoutDirection="rtl">

    <TextView
        android:id="@+id/w_t_title"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:text="مدرسة التوحيد"
        android:textColor="#FDE68A"
        android:textSize="14sp"
        android:textStyle="bold"
        android:maxLines="1" />

    <TextView
        android:id="@+id/w_t_stats"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:text="النتائج: 0 • المتوسط: 0%"
        android:textColor="#FFFFFF"
        android:textSize="12sp"
        android:maxLines="1" />

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="8dp"
        android:orientation="horizontal">
        <TextView
            android:id="@+id/w_t_btn_exams"
            android:layout_width="0dp"
            android:layout_height="30dp"
            android:layout_weight="1"
            android:layout_marginEnd="4dp"
            android:background="@drawable/widget_btn_gold"
            android:gravity="center"
            android:text="الاختبارات"
            android:textColor="#090D16"
            android:textSize="11sp"
            android:textStyle="bold" />
        <TextView
            android:id="@+id/w_t_btn_results"
            android:layout_width="0dp"
            android:layout_height="30dp"
            android:layout_weight="1"
            android:background="@drawable/widget_btn_dark"
            android:gravity="center"
            android:text="النتائج"
            android:textColor="#F8FAFC"
            android:textSize="11sp"
            android:textStyle="bold" />
    </LinearLayout>
</LinearLayout>
`, 'utf8');

fs.writeFileSync(path.join(LAYOUT_DIR, 'widget_tawhid_reminders.xml'), `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/w_root_rem"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_bg_dark"
    android:orientation="vertical"
    android:padding="12dp"
    android:layoutDirection="rtl">

    <TextView
        android:id="@+id/w_r_title"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:text="تذكيرات مدرسة التوحيد"
        android:textColor="#F5C451"
        android:textSize="13sp"
        android:textStyle="bold"
        android:maxLines="1" />

    <TextView
        android:id="@+id/w_r_next"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="5dp"
        android:text="لا توجد تذكيرات معلّقة حالياً"
        android:textColor="#F8FAFC"
        android:textSize="12sp"
        android:maxLines="2"
        android:ellipsize="end" />

    <TextView
        android:id="@+id/w_r_cta"
        android:layout_width="match_parent"
        android:layout_height="28dp"
        android:layout_marginTop="8dp"
        android:background="@drawable/widget_btn_gold"
        android:gravity="center"
        android:text="فتح مركز التذكيرات"
        android:textColor="#090D16"
        android:textSize="11sp"
        android:textStyle="bold" />
</LinearLayout>
`, 'utf8');

fs.writeFileSync(path.join(XML_DIR, 'widget_info_light.xml'), `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="180dp"
    android:minHeight="60dp"
    android:targetCellWidth="3"
    android:targetCellHeight="1"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_tawhid_light"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`, 'utf8');

fs.writeFileSync(path.join(XML_DIR, 'widget_info_transparent.xml'), `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="220dp"
    android:minHeight="96dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_tawhid_transparent"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`, 'utf8');

fs.writeFileSync(path.join(XML_DIR, 'widget_info_reminders.xml'), `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="220dp"
    android:minHeight="96dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_tawhid_reminders"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`, 'utf8');


fs.writeFileSync(path.join(VALUES_DIR, 'tawhid_shortcuts_strings.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="sc_exams_short">اختبار جديد</string>
    <string name="sc_exams_long">إنشاء اختبار جديد في مدرسة التوحيد</string>
    <string name="sc_studio_short">البطاقات</string>
    <string name="sc_studio_long">فتح استوديو البطاقات التعليمية</string>
    <string name="sc_results_short">النتائج</string>
    <string name="sc_results_long">عرض نتائج الطلاب والتحليلات</string>
</resources>
`, 'utf8');

fs.writeFileSync(path.join(XML_DIR, 'shortcuts.xml'), `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
  <shortcut
      android:shortcutId="sc_exams"
      android:enabled="true"
      android:icon="@drawable/tawhid_icon_01"
      android:shortcutShortLabel="@string/sc_exams_short"
      android:shortcutLongLabel="@string/sc_exams_long">
    <intent
        android:action="android.intent.action.VIEW"
        android:targetPackage="com.tawhid.exams"
        android:targetClass="com.tawhid.exams.MainActivity">
      <extra android:name="tawhid_target_tab" android:value="exams" />
    </intent>
  </shortcut>
  <shortcut
      android:shortcutId="sc_studio"
      android:enabled="true"
      android:icon="@drawable/tawhid_icon_05"
      android:shortcutShortLabel="@string/sc_studio_short"
      android:shortcutLongLabel="@string/sc_studio_long">
    <intent
        android:action="android.intent.action.VIEW"
        android:targetPackage="com.tawhid.exams"
        android:targetClass="com.tawhid.exams.MainActivity">
      <extra android:name="tawhid_target_tab" android:value="studio" />
    </intent>
  </shortcut>
  <shortcut
      android:shortcutId="sc_results"
      android:enabled="true"
      android:icon="@drawable/tawhid_icon_19"
      android:shortcutShortLabel="@string/sc_results_short"
      android:shortcutLongLabel="@string/sc_results_long">
    <intent
        android:action="android.intent.action.VIEW"
        android:targetPackage="com.tawhid.exams"
        android:targetClass="com.tawhid.exams.MainActivity">
      <extra android:name="tawhid_target_tab" android:value="results" />
    </intent>
  </shortcut>
</shortcuts>
`, 'utf8');


// 5. Write Java Native Classes (Pure Java 17 + Standard AndroidX — ZERO external Gradle deps!)
fs.writeFileSync(path.join(JAVA_PKG_DIR, 'MainActivity.java'), `package com.tawhid.exams;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private TawhidNativeBridge nativeBridge;
    private boolean bridgeAttached = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        nativeBridge = new TawhidNativeBridge(this);
        attachNativeBridge();
        handleDeepLinkIntent(getIntent());
    }

    @Override
    public void onStart() {
        super.onStart();
        attachNativeBridge();
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleDeepLinkIntent(intent);
    }

    @Override
    public void onDestroy() {
        if (nativeBridge != null) {
            nativeBridge.releaseResources();
        }
        super.onDestroy();
    }

    private void attachNativeBridge() {
        if (bridgeAttached || nativeBridge == null) return;
        if (this.bridge != null && this.bridge.getWebView() != null) {
            final WebView wv = this.bridge.getWebView();
            wv.addJavascriptInterface(nativeBridge, "TawhidNative");
            bridgeAttached = true;
            wv.postDelayed(() -> {
                try {
                    wv.evaluateJavascript(
                        "(function(){if(!window.TawhidNative && !sessionStorage.getItem('tw_nt_reloaded')){sessionStorage.setItem('tw_nt_reloaded','1');location.reload();}})();",
                        null
                    );
                } catch (Throwable ignored) {}
            }, 350L);
        }
    }

    private void handleDeepLinkIntent(Intent intent) {
        if (intent == null) return;
        String tab = intent.getStringExtra("tawhid_target_tab");
        if (tab == null || tab.isEmpty()) return;
        final String safeTab = tab.replaceAll("[^a-zA-Z0-9_-]", "");
        if (safeTab.isEmpty()) return;
        final long[] delays = new long[] { 450L, 1100L, 1900L };
        final String token = String.valueOf(System.currentTimeMillis());
        for (long d : delays) {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                this.bridge.getWebView().postDelayed(() -> {
                    if (this.bridge != null && this.bridge.getWebView() != null) {
                        this.bridge.getWebView().evaluateJavascript(
                            "(function(){if(window.__twDlTok==='" + token + "')return;if(window.App && typeof window.App.goTab==='function'){window.__twDlTok='" + token + "';window.App.goTab('" + safeTab + "');}})();",
                            null
                        );
                    }
                }, d);
            }
        }
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidNativeBridge.java'), `package com.tawhid.exams;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Base64;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.media.ToneGenerator;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import org.json.JSONArray;
import org.json.JSONObject;

public class TawhidNativeBridge {
    public static final String PREFS_WIDGET = "tawhid_widget_prefs";
    public static final String PREFS_REMINDERS = "tawhid_reminders_prefs";
    public static final String PREFS_ICON = "tawhid_icon_prefs";
    public static final String CH_EXAMS = "tawhid_exams_ch";
    public static final String CH_REMINDERS = "tawhid_reminders_ch";
    public static final String CH_ALERTS = "tawhid_alerts_ch";
    public static final String CH_SYNC = "tawhid_sync_ch";

    private static final String[] VALID_ALIASES = new String[] {
        "AliasIcon01","AliasIcon02","AliasIcon03","AliasIcon04","AliasIcon05",
        "AliasIcon06","AliasIcon07","AliasIcon08","AliasIcon09","AliasIcon10",
        "AliasIcon11","AliasIcon12","AliasIcon13","AliasIcon14","AliasIcon15",
        "AliasIcon16","AliasIcon17","AliasIcon18","AliasIcon19","AliasIcon20"
    };

    private final Activity activity;
    private final Context ctx;
    private final Object toneLock = new Object();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private ToneGenerator activeTone;

    public TawhidNativeBridge(Activity activity) {
        this.activity = activity;
        this.ctx = activity.getApplicationContext();
        ensureNotificationChannels(this.ctx);
    }

    public static void ensureNotificationChannels(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel exams = new NotificationChannel(CH_EXAMS, "نتائج الاختبارات", NotificationManager.IMPORTANCE_HIGH);
        exams.enableVibration(true);
        nm.createNotificationChannel(exams);

        NotificationChannel reminders = new NotificationChannel(CH_REMINDERS, "التذكيرات المجدولة", NotificationManager.IMPORTANCE_HIGH);
        reminders.enableVibration(true);
        nm.createNotificationChannel(reminders);

        NotificationChannel alerts = new NotificationChannel(CH_ALERTS, "تنبيهات المنظومة", NotificationManager.IMPORTANCE_DEFAULT);
        alerts.enableVibration(true);
        nm.createNotificationChannel(alerts);

        NotificationChannel sync = new NotificationChannel(CH_SYNC, "حالة المزامنة", NotificationManager.IMPORTANCE_LOW);
        sync.enableVibration(false);
        nm.createNotificationChannel(sync);
    }

    public static String channelForCategory(String category) {
        if ("exam_results".equals(category)) return CH_EXAMS;
        if ("reminders".equals(category)) return CH_REMINDERS;
        if ("sync_status".equals(category)) return CH_SYNC;
        return CH_ALERTS;
    }

    public static void postSystemNotification(Context context, String category, String title, String body, String targetTab, int notifId) {
        ensureNotificationChannels(context);
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }
        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (targetTab != null && !targetTab.isEmpty()) {
            intent.putExtra("tawhid_target_tab", targetTab);
        }
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pi = PendingIntent.getActivity(context, notifId, intent, flags);
        String chId = channelForCategory(category);
        Intent snoozeIntent = new Intent(context, TawhidNotifActionReceiver.class);
        snoozeIntent.setAction("com.tawhid.exams.ACTION_SNOOZE_15");
        snoozeIntent.putExtra("notifId", notifId);
        snoozeIntent.putExtra("title", title != null ? title : "تذكير مدرسة التوحيد");
        snoozeIntent.putExtra("body", body != null ? body : "");
        snoozeIntent.putExtra("targetTab", targetTab != null ? targetTab : "exams");
        PendingIntent snoozePi = PendingIntent.getBroadcast(context, (notifId & 0x3FFFFFFF) + 50000, snoozeIntent, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, chId)
            .setSmallIcon(R.drawable.ic_stat_tawhid)
            .setContentTitle(title != null ? title : "مدرسة التوحيد")
            .setContentText(body != null ? body : "")
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body != null ? body : ""))
            .setAutoCancel(true)
            .setGroup("com.tawhid.exams.NOTIF_GROUP")
            .setContentIntent(pi)
            .addAction(R.drawable.ic_stat_tawhid, "فتح", pi)
            .addAction(R.drawable.ic_stat_tawhid, "تأجيل 15 د", snoozePi)
            .setPriority(CH_SYNC.equals(chId) ? NotificationCompat.PRIORITY_LOW : NotificationCompat.PRIORITY_HIGH);

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(notifId, builder.build());
        }
    }

    private Vibrator getVibrator() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                return vm != null ? vm.getDefaultVibrator() : null;
            }
            return (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
        } catch (Throwable ignored) {
            return null;
        }
    }

    @JavascriptInterface
    public String getDeviceCapabilitiesJson() {
        JSONObject out = new JSONObject();
        try {
            out.put("isNativeAndroid", true);
            out.put("sdkInt", Build.VERSION.SDK_INT);

            Vibrator v = getVibrator();
            boolean hasVib = v != null && v.hasVibrator();
            boolean hasAmp = hasVib && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && v.hasAmplitudeControl();
            out.put("hasVibrator", hasVib);
            out.put("hasAmplitudeControl", hasAmp);

            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            int ringer = am != null ? am.getRingerMode() : AudioManager.RINGER_MODE_NORMAL;
            String ringerStr = ringer == AudioManager.RINGER_MODE_SILENT ? "silent"
                : (ringer == AudioManager.RINGER_MODE_VIBRATE ? "vibrate" : "normal");
            out.put("ringerMode", ringerStr);

            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            boolean dnd = false;
            if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                int filter = nm.getCurrentInterruptionFilter();
                dnd = filter == NotificationManager.INTERRUPTION_FILTER_NONE
                    || filter == NotificationManager.INTERRUPTION_FILTER_ALARMS;
            }
            out.put("dndActive", dnd);

            boolean notifPerm = true;
            if (Build.VERSION.SDK_INT >= 33) {
                notifPerm = ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
            }
            out.put("notifPermGranted", notifPerm);

            SharedPreferences sp = ctx.getSharedPreferences(PREFS_ICON, Context.MODE_PRIVATE);
            out.put("activeAlias", sp.getString("active_alias", "AliasIcon01"));
        } catch (Throwable ignored) {}
        return out.toString();
    }

    @JavascriptInterface
    public String playNativeSound(String category, int volumePct) {
        try {
            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                int ringer = am.getRingerMode();
                if (ringer == AudioManager.RINGER_MODE_SILENT || ringer == AudioManager.RINGER_MODE_VIBRATE) {
                    return "muted_by_system";
                }
            }
            if ("notif".equals(category) || "reminder".equals(category)) {
                Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                if (uri != null) {
                    Ringtone ringtone = RingtoneManager.getRingtone(ctx, uri);
                    if (ringtone != null) {
                        ringtone.play();
                        return "played_ringtone";
                    }
                }
            }
            int vol = Math.max(10, Math.min(100, volumePct));
            AudioFocusRequest focusReq = null;
            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                focusReq = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .build();
                am.requestAudioFocus(focusReq);
            }
            int tone = ToneGenerator.TONE_PROP_BEEP;
            if ("success".equals(category)) tone = ToneGenerator.TONE_PROP_ACK;
            else if ("error".equals(category)) tone = ToneGenerator.TONE_PROP_NACK;
            else if ("warn".equals(category)) tone = ToneGenerator.TONE_PROP_BEEP2;
            synchronized (toneLock) {
                if (activeTone != null) {
                    try { activeTone.release(); } catch (Throwable ignored) {}
                }
                activeTone = new ToneGenerator(AudioManager.STREAM_NOTIFICATION, vol);
                activeTone.startTone(tone, 140);
            }
            if (am != null && focusReq != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                final AudioFocusRequest reqToDrop = focusReq;
                mainHandler.postDelayed(() -> {
                    try { am.abandonAudioFocusRequest(reqToDrop); } catch (Throwable ignored) {}
                }, 220L);
            }
            return "played_tone";
        } catch (Throwable e) {
            return "error";
        }
    }

    @JavascriptInterface
    public boolean vibrateNative(String patternCsv, int amplitude) {
        try {
            Vibrator v = getVibrator();
            if (v == null || !v.hasVibrator()) return false;
            String[] parts = (patternCsv != null ? patternCsv : "25").split("[^0-9]+");
            long[] timings = new long[Math.max(1, Math.min(8, parts.length)) + 1];
            timings[0] = 0L;
            int idx = 1;
            for (String p : parts) {
                if (idx >= timings.length) break;
                if (p == null || p.isEmpty()) continue;
                long val = Long.parseLong(p);
                timings[idx++] = Math.max(10L, Math.min(450L, val));
            }
            if (idx == 1) timings[1] = 25L;
            int amp = Math.max(20, Math.min(255, amplitude));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (v.hasAmplitudeControl()) {
                    int[] amps = new int[timings.length];
                    for (int i = 0; i < timings.length; i++) {
                        amps[i] = (i % 2 == 1) ? amp : 0;
                    }
                    v.vibrate(VibrationEffect.createWaveform(timings, amps, -1));
                } else {
                    v.vibrate(VibrationEffect.createWaveform(timings, -1));
                }
            } else {
                v.vibrate(timings, -1);
            }
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    @JavascriptInterface
    public boolean showNativeNotification(String category, String title, String body, String targetTab) {
        try {
            int id = (int) (System.currentTimeMillis() & 0x7FFFFFFF);
            postSystemNotification(ctx, category, title, body, targetTab, id);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    @JavascriptInterface
    public void requestNotificationPermission() {
        activity.runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 33) {
                ActivityCompat.requestPermissions(activity, new String[] { Manifest.permission.POST_NOTIFICATIONS }, 4078);
            }
        });
    }

    @JavascriptInterface
    public void openNotificationSettings() {
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    intent.putExtra(Settings.EXTRA_APP_PACKAGE, ctx.getPackageName());
                } else {
                    intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                }
                activity.startActivity(intent);
            } catch (Throwable ignored) {}
        });
    }

    @JavascriptInterface
    public boolean scheduleNativeReminder(int reqCode, String title, String body, long triggerAtMs, String targetTab) {
        try {
            scheduleAlarmInternal(ctx, reqCode, title, body, triggerAtMs, targetTab);
            SharedPreferences sp = ctx.getSharedPreferences(PREFS_REMINDERS, Context.MODE_PRIVATE);
            JSONArray arr = new JSONArray(sp.getString("items", "[]"));
            JSONArray next = new JSONArray();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o != null && o.optInt("reqCode", -1) != reqCode) next.put(o);
            }
            JSONObject rec = new JSONObject();
            rec.put("reqCode", reqCode);
            rec.put("title", title);
            rec.put("body", body);
            rec.put("triggerAtMs", triggerAtMs);
            rec.put("targetTab", targetTab != null ? targetTab : "exams");
            next.put(rec);
            sp.edit().putString("items", next.toString()).apply();
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static void removePersistedReminder(Context context, int reqCode) {
        try {
            SharedPreferences sp = context.getSharedPreferences(PREFS_REMINDERS, Context.MODE_PRIVATE);
            JSONArray arr = new JSONArray(sp.getString("items", "[]"));
            JSONArray next = new JSONArray();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o != null && o.optInt("reqCode", -1) != reqCode) next.put(o);
            }
            sp.edit().putString("items", next.toString()).apply();
        } catch (Throwable ignored) {}
    }

    @JavascriptInterface
    public boolean cancelNativeReminder(int reqCode) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            Intent i = new Intent(ctx, TawhidReminderReceiver.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pi = PendingIntent.getBroadcast(ctx, reqCode, i, flags);
            if (am != null) am.cancel(pi);
            removePersistedReminder(ctx, reqCode);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static void scheduleAlarmInternal(Context context, int reqCode, String title, String body, long triggerAtMs, String targetTab) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent intent = new Intent(context, TawhidReminderReceiver.class);
        intent.putExtra("title", title);
        intent.putExtra("body", body);
        intent.putExtra("targetTab", targetTab != null ? targetTab : "exams");
        intent.putExtra("reqCode", reqCode);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getBroadcast(context, reqCode, intent, flags);

        long when = Math.max(System.currentTimeMillis() + 2000L, triggerAtMs);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, when, pi);
        }
    }

    @JavascriptInterface
    public boolean setLauncherIcon(String aliasName) {
        String target = null;
        for (String a : VALID_ALIASES) {
            if (a.equals(aliasName)) { target = a; break; }
        }
        if (target == null) return false;
        try {
            PackageManager pm = ctx.getPackageManager();
            String pkg = ctx.getPackageName();
            // CRITICAL RULE: Enable new alias FIRST before disabling others so Android Launcher never drops the app!
            pm.setComponentEnabledSetting(
                new ComponentName(pkg, pkg + "." + target),
                PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                PackageManager.DONT_KILL_APP
            );
            for (String a : VALID_ALIASES) {
                if (!a.equals(target)) {
                    pm.setComponentEnabledSetting(
                        new ComponentName(pkg, pkg + "." + a),
                        PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                        PackageManager.DONT_KILL_APP
                    );
                }
            }
            ctx.getSharedPreferences(PREFS_ICON, Context.MODE_PRIVATE)
                .edit().putString("active_alias", target).apply();
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static void refreshAllSixWidgets(Context context) {
        try { TawhidCompactWidget.refreshAll(context); } catch (Throwable ignored) {}
        try { TawhidMediumWidget.refreshAll(context); } catch (Throwable ignored) {}
        try { TawhidDarkWidget.refreshAll(context); } catch (Throwable ignored) {}
        try { TawhidLightWidget.refreshAll(context); } catch (Throwable ignored) {}
        try { TawhidTransparentWidget.refreshAll(context); } catch (Throwable ignored) {}
        try { TawhidRemindersWidget.refreshAll(context); } catch (Throwable ignored) {}
    }

    @JavascriptInterface
    public boolean syncWidgetData(String schoolName, int examsCount, int resultsCount, int avgPct, String topStudent) {
        return syncWidgetDataEx(schoolName, examsCount, resultsCount, avgPct, topStudent, "");
    }

    @JavascriptInterface
    public boolean syncWidgetDataEx(String schoolName, int examsCount, int resultsCount, int avgPct, String topStudent, String nextReminder) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS_WIDGET, Context.MODE_PRIVATE);
            sp.edit()
                .putString("school", schoolName != null ? schoolName : "مدرسة التوحيد")
                .putInt("exams", Math.max(0, examsCount))
                .putInt("results", Math.max(0, resultsCount))
                .putInt("avg", Math.max(0, Math.min(100, avgPct)))
                .putString("top", topStudent != null ? topStudent : "")
                .putString("nextReminder", nextReminder != null ? nextReminder : "")
                .apply();
            refreshAllSixWidgets(ctx);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    @JavascriptInterface
    public String writeShareImage(String fileName, String base64Data) {
        try {
            if (base64Data == null || base64Data.length() < 16) return "";
            String cleanName = (fileName != null ? fileName : "tawhid_share.jpg").replaceAll("[^a-zA-Z0-9._-]", "_");
            if (cleanName.isEmpty() || cleanName.startsWith(".")) cleanName = "tawhid_share_" + System.currentTimeMillis() + ".jpg";
            if (!cleanName.startsWith("tawhid_share_")) cleanName = "tawhid_share_" + cleanName;
            String cleanB64 = base64Data.trim();
            int commaIdx = cleanB64.indexOf(',');
            if (commaIdx >= 0) cleanB64 = cleanB64.substring(commaIdx + 1);
            byte[] bytes = Base64.decode(cleanB64, Base64.DEFAULT);
            if (bytes == null || bytes.length < 16) return "";
            File outFile = new File(ctx.getCacheDir(), cleanName);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }
            return cleanName;
        } catch (Throwable ignored) {
            return "";
        }
    }

    @JavascriptInterface
    public boolean shareCachedImages(String fileNamesJson, String title, String caption) {
        try {
            JSONArray arr = new JSONArray(fileNamesJson != null ? fileNamesJson : "[]");
            final ArrayList<Uri> uris = new ArrayList<>();
            final String authority = ctx.getPackageName() + ".fileprovider";
            for (int i = 0; i < arr.length(); i++) {
                String nm = arr.optString(i, "").replaceAll("[^a-zA-Z0-9._-]", "_");
                if (nm.isEmpty()) continue;
                File f = new File(ctx.getCacheDir(), nm);
                if (!f.exists() || f.length() < 16) continue;
                Uri contentUri = FileProvider.getUriForFile(ctx, authority, f);
                if (contentUri != null) uris.add(contentUri);
            }
            if (uris.isEmpty()) return false;

            final Intent sendIntent = new Intent(uris.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
            sendIntent.setType("image/*");
            if (uris.size() == 1) {
                sendIntent.putExtra(Intent.EXTRA_STREAM, uris.get(0));
                sendIntent.setClipData(ClipData.newRawUri("image", uris.get(0)));
            } else {
                sendIntent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
                ClipData clip = ClipData.newRawUri("images", uris.get(0));
                for (int i = 1; i < uris.size(); i++) {
                    clip.addItem(new ClipData.Item(uris.get(i)));
                }
                sendIntent.setClipData(clip);
            }
            if (caption != null && !caption.trim().isEmpty()) {
                sendIntent.putExtra(Intent.EXTRA_TEXT, caption.trim());
            }
            if (title != null && !title.trim().isEmpty()) {
                sendIntent.putExtra(Intent.EXTRA_SUBJECT, title.trim());
            }
            sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            final String chooserTitle = (title != null && !title.trim().isEmpty())
                ? title.trim()
                : (uris.size() == 1 ? "مشاركة الصورة" : ("مشاركة " + uris.size() + " صور دفعة واحدة"));
            final Intent chooser = Intent.createChooser(sendIntent, chooserTitle);
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (activity != null) {
                activity.runOnUiThread(() -> {
                    try {
                        activity.startActivity(chooser);
                    } catch (Throwable ignored) {}
                });
            } else {
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(chooser);
            }
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    @JavascriptInterface
    public int purgeOldShareCache() {
        int removed = 0;
        try {
            File cacheDir = ctx.getCacheDir();
            if (cacheDir == null || !cacheDir.exists()) return 0;
            File[] files = cacheDir.listFiles();
            if (files == null) return 0;
            long cutoff = System.currentTimeMillis() - (24L * 60L * 60L * 1000L);
            for (File f : files) {
                if (f != null && f.isFile() && f.getName().startsWith("tawhid_share_") && f.lastModified() < cutoff) {
                    if (f.delete()) removed++;
                }
            }
        } catch (Throwable ignored) {}
        return removed;
    }

    public void releaseResources() {
        synchronized (toneLock) {
            if (activeTone != null) {
                try { activeTone.release(); } catch (Throwable ignored) {}
                activeTone = null;
            }
        }
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidReminderReceiver.java'), `package com.tawhid.exams;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class TawhidReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        String tab = intent.getStringExtra("targetTab");
        int reqCode = intent.getIntExtra("reqCode", (int) (System.currentTimeMillis() & 0x7FFFFFFF));
        TawhidNativeBridge.removePersistedReminder(context, reqCode);
        TawhidNativeBridge.postSystemNotification(context, "reminders", title, body, tab, reqCode);
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidBootReceiver.java'), `package com.tawhid.exams;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

public class TawhidBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }
        try {
            SharedPreferences sp = context.getSharedPreferences(TawhidNativeBridge.PREFS_REMINDERS, Context.MODE_PRIVATE);
            JSONArray arr = new JSONArray(sp.getString("items", "[]"));
            long now = System.currentTimeMillis();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                long due = o.optLong("triggerAtMs", 0L);
                if (due > now) {
                    TawhidNativeBridge.scheduleAlarmInternal(
                        context,
                        o.optInt("reqCode", 100 + i),
                        o.optString("title", "تذكير مدرسة التوحيد"),
                        o.optString("body", ""),
                        due,
                        o.optString("targetTab", "exams")
                    );
                }
            }
        } catch (Throwable ignored) {}
        TawhidNativeBridge.refreshAllSixWidgets(context);
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidCompactWidget.java'), `package com.tawhid.exams;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

public class TawhidCompactWidget extends AppWidgetProvider {
    private static PendingIntent tabIntent(Context ctx, String tab, int code) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("tawhid_target_tab", tab);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(ctx, code, i, flags);
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TawhidCompactWidget.class));
        if (ids != null && ids.length > 0) {
            updateWidgets(ctx, mgr, ids);
        }
    }

    private static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        try {
        SharedPreferences sp = ctx.getSharedPreferences(TawhidNativeBridge.PREFS_WIDGET, Context.MODE_PRIVATE);
        String school = sp.getString("school", "مدرسة التوحيد");
        int exams = sp.getInt("exams", 0);
        int results = sp.getInt("results", 0);
        int avg = sp.getInt("avg", 0);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_tawhid_compact);
            v.setTextViewText(R.id.w_c_title, school);
            v.setTextViewText(R.id.w_c_stats, exams + " اختبار • " + results + " نتيجة • " + avg + "%");
            v.setOnClickPendingIntent(R.id.w_root_compact, tabIntent(ctx, "home", 1101));
            v.setOnClickPendingIntent(R.id.w_c_btn_exams, tabIntent(ctx, "exams", 1102));
            v.setOnClickPendingIntent(R.id.w_c_btn_studio, tabIntent(ctx, "studio", 1103));
            mgr.updateAppWidget(id, v);
        }
        } catch (Throwable ignored) {}
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidMediumWidget.java'), `package com.tawhid.exams;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

public class TawhidMediumWidget extends AppWidgetProvider {
    private static PendingIntent tabIntent(Context ctx, String tab, int code) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("tawhid_target_tab", tab);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(ctx, code, i, flags);
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TawhidMediumWidget.class));
        if (ids != null && ids.length > 0) {
            updateWidgets(ctx, mgr, ids);
        }
    }

    private static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        try {
        SharedPreferences sp = ctx.getSharedPreferences(TawhidNativeBridge.PREFS_WIDGET, Context.MODE_PRIVATE);
        String school = sp.getString("school", "مدرسة التوحيد 2027");
        int exams = sp.getInt("exams", 0);
        int results = sp.getInt("results", 0);
        int avg = sp.getInt("avg", 0);
        String top = sp.getString("top", "");
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_tawhid_medium);
            v.setTextViewText(R.id.w_m_title, school);
            v.setTextViewText(R.id.w_m_stats, "الاختبارات: " + exams + " • النتائج: " + results + " • المتوسط: " + avg + "%");
            v.setTextViewText(R.id.w_m_top, top.isEmpty() ? "جاهز للعمل والمتابعة" : ("متصدّر الصف: " + top));
            v.setOnClickPendingIntent(R.id.w_root_medium, tabIntent(ctx, "home", 1201));
            v.setOnClickPendingIntent(R.id.w_m_btn_exams, tabIntent(ctx, "exams", 1202));
            v.setOnClickPendingIntent(R.id.w_m_btn_studio, tabIntent(ctx, "studio", 1203));
            v.setOnClickPendingIntent(R.id.w_m_btn_results, tabIntent(ctx, "results", 1204));
            v.setOnClickPendingIntent(R.id.w_m_btn_settings, tabIntent(ctx, "settings", 1205));
            mgr.updateAppWidget(id, v);
        }
        } catch (Throwable ignored) {}
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidDarkWidget.java'), `package com.tawhid.exams;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

public class TawhidDarkWidget extends AppWidgetProvider {
    private static PendingIntent tabIntent(Context ctx, String tab, int code) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("tawhid_target_tab", tab);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(ctx, code, i, flags);
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TawhidDarkWidget.class));
        if (ids != null && ids.length > 0) {
            updateWidgets(ctx, mgr, ids);
        }
    }

    private static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        try {
        SharedPreferences sp = ctx.getSharedPreferences(TawhidNativeBridge.PREFS_WIDGET, Context.MODE_PRIVATE);
        String school = sp.getString("school", "مدرسة التوحيد 2027");
        int exams = sp.getInt("exams", 0);
        int results = sp.getInt("results", 0);
        int avg = sp.getInt("avg", 0);
        String top = sp.getString("top", "");
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_tawhid_dark);
            v.setTextViewText(R.id.w_d_title, school);
            v.setTextViewText(R.id.w_d_stats, "الاختبارات: " + exams + " • النتائج: " + results + " • المتوسط: " + avg + "%");
            v.setTextViewText(R.id.w_d_top, top.isEmpty() ? "وضع ليلي متميّز • جاهز" : ("متصدّر الصف: " + top));
            v.setOnClickPendingIntent(R.id.w_root_dark, tabIntent(ctx, "home", 1301));
            v.setOnClickPendingIntent(R.id.w_d_btn_exams, tabIntent(ctx, "exams", 1302));
            v.setOnClickPendingIntent(R.id.w_d_btn_studio, tabIntent(ctx, "studio", 1303));
            v.setOnClickPendingIntent(R.id.w_d_btn_results, tabIntent(ctx, "results", 1304));
            mgr.updateAppWidget(id, v);
        }
        } catch (Throwable ignored) {}
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidNotifActionReceiver.java'), `package com.tawhid.exams;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class TawhidNotifActionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        if ("com.tawhid.exams.ACTION_SNOOZE_15".equals(intent.getAction())) {
            int notifId = intent.getIntExtra("notifId", 0);
            String title = intent.getStringExtra("title");
            String body = intent.getStringExtra("body");
            String tab = intent.getStringExtra("targetTab");
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && notifId != 0) nm.cancel(notifId);
            long snoozeAt = System.currentTimeMillis() + (15L * 60L * 1000L);
            int newCode = (int) ((System.currentTimeMillis() & 0x3FFFFFFF) + 70000);
            TawhidNativeBridge.scheduleAlarmInternal(context, newCode, title != null ? title : "تذكير مؤجّل", body != null ? body : "", snoozeAt, tab != null ? tab : "exams");
        }
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidLightWidget.java'), `package com.tawhid.exams;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

public class TawhidLightWidget extends AppWidgetProvider {
    private static PendingIntent tabIntent(Context ctx, String tab, int code) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("tawhid_target_tab", tab);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(ctx, code, i, flags);
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TawhidLightWidget.class));
        if (ids != null && ids.length > 0) updateWidgets(ctx, mgr, ids);
    }

    private static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        try {
        SharedPreferences sp = ctx.getSharedPreferences(TawhidNativeBridge.PREFS_WIDGET, Context.MODE_PRIVATE);
        String school = sp.getString("school", "مدرسة التوحيد 2027");
        int exams = sp.getInt("exams", 0);
        int results = sp.getInt("results", 0);
        int avg = sp.getInt("avg", 0);
        String top = sp.getString("top", "");
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_tawhid_light);
            v.setTextViewText(R.id.w_l_title, school);
            v.setTextViewText(R.id.w_l_stats, "الاختبارات: " + exams + " • النتائج: " + results + " • المتوسط: " + avg + "%");
            v.setTextViewText(R.id.w_l_top, top.isEmpty() ? "جاهز للمتابعة اليومية" : ("الأول: " + top));
            v.setOnClickPendingIntent(R.id.w_root_light, tabIntent(ctx, "home", 1401));
            mgr.updateAppWidget(id, v);
        }
        } catch (Throwable ignored) {}
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidTransparentWidget.java'), `package com.tawhid.exams;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

public class TawhidTransparentWidget extends AppWidgetProvider {
    private static PendingIntent tabIntent(Context ctx, String tab, int code) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("tawhid_target_tab", tab);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(ctx, code, i, flags);
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TawhidTransparentWidget.class));
        if (ids != null && ids.length > 0) updateWidgets(ctx, mgr, ids);
    }

    private static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        try {
        SharedPreferences sp = ctx.getSharedPreferences(TawhidNativeBridge.PREFS_WIDGET, Context.MODE_PRIVATE);
        String school = sp.getString("school", "مدرسة التوحيد");
        int results = sp.getInt("results", 0);
        int avg = sp.getInt("avg", 0);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_tawhid_transparent);
            v.setTextViewText(R.id.w_t_title, school);
            v.setTextViewText(R.id.w_t_stats, "النتائج: " + results + " • المتوسط: " + avg + "%");
            v.setOnClickPendingIntent(R.id.w_root_trans, tabIntent(ctx, "home", 1501));
            v.setOnClickPendingIntent(R.id.w_t_btn_exams, tabIntent(ctx, "exams", 1502));
            v.setOnClickPendingIntent(R.id.w_t_btn_results, tabIntent(ctx, "results", 1503));
            mgr.updateAppWidget(id, v);
        }
        } catch (Throwable ignored) {}
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }
}
`, 'utf8');

fs.writeFileSync(path.join(JAVA_PKG_DIR, 'TawhidRemindersWidget.java'), `package com.tawhid.exams;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

public class TawhidRemindersWidget extends AppWidgetProvider {
    private static PendingIntent tabIntent(Context ctx, String tab, int code) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        i.putExtra("tawhid_target_tab", tab);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(ctx, code, i, flags);
    }

    public static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TawhidRemindersWidget.class));
        if (ids != null && ids.length > 0) updateWidgets(ctx, mgr, ids);
    }

    private static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        try {
        SharedPreferences sp = ctx.getSharedPreferences(TawhidNativeBridge.PREFS_WIDGET, Context.MODE_PRIVATE);
        String nextRem = sp.getString("nextReminder", "");
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_tawhid_reminders);
            v.setTextViewText(R.id.w_r_next, nextRem.isEmpty() ? "لا توجد تذكيرات معلّقة حالياً" : ("القادم: " + nextRem));
            v.setOnClickPendingIntent(R.id.w_root_rem, tabIntent(ctx, "settings", 1601));
            v.setOnClickPendingIntent(R.id.w_r_cta, tabIntent(ctx, "settings", 1602));
            mgr.updateAppWidget(id, v);
        }
        } catch (Throwable ignored) {}
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }
}
`, 'utf8');


// 5b. Ensure FileProvider file_paths.xml exposes cache-path for native single & multi-image sharing
const FILE_PATHS_XML = path.join(XML_DIR, 'file_paths.xml');
if (fs.existsSync(FILE_PATHS_XML)) {
  let fp = fs.readFileSync(FILE_PATHS_XML, 'utf8');
  if (!fp.includes('<cache-path')) {
    fp = fp.replace('</paths>', '    <cache-path name="tawhid_share_cache" path="." />\n</paths>');
    fs.writeFileSync(FILE_PATHS_XML, fp, 'utf8');
  }
} else {
  fs.writeFileSync(FILE_PATHS_XML, `<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <external-path name="my_images" path="." />
    <cache-path name="my_cache_images" path="." />
</paths>
`, 'utf8');
}

// 6. Patch AndroidManifest.xml cleanly & idempotently
if (fs.existsSync(MANIFEST_PATH)) {
  let xml = fs.readFileSync(MANIFEST_PATH, 'utf8');

  // 6a-0. Enable largeHeap & hardwareAccelerated on <application> to prevent Android OOM/LMK crashes during HD image share!
  if (!xml.includes('android:largeHeap=')) {
    xml = xml.replace(/<application\b/, '<application\n        android:largeHeap="true"');
  }
  if (!xml.includes('android:hardwareAccelerated=')) {
    xml = xml.replace(/<application\b/, '<application\n        android:hardwareAccelerated="true"');
  }

  // 6a. Add required native permissions cleanly right after INTERNET (leaving INTERNET line intact for build-apk.yml!)
  for (const perm of ['POST_NOTIFICATIONS', 'VIBRATE', 'RECEIVE_BOOT_COMPLETED']) {
    if (!xml.includes('android.permission.' + perm)) {
      xml = xml.replace(
        '<uses-permission android:name="android.permission.INTERNET" />',
        '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.' + perm + '" />'
      );
    }
  }

  // 6b. Detect exact android:name of MainActivity (e.g. ".MainActivity" or "com.tawhid.exams.MainActivity")
  const actMatch = xml.match(/<activity\b[^>]*android:name="([^"]*MainActivity)"[^>]*>[\s\S]*?<\/activity>/);
  if (actMatch && !xml.includes('<!-- NEON_TITAN_ALIASES_START -->')) {
    const mainActName = actMatch[1];
    const cleanMainAct = actMatch[0].replace(
      /<intent-filter>\s*<action android:name="android\.intent\.action\.MAIN"\s*\/>\s*<category android:name="android\.intent\.category\.LAUNCHER"\s*\/>\s*<\/intent-filter>/g,
      ''
    );

    const aliasesXml = ICON_ENTRIES.map(([num, , alias], idx) => `
        <activity-alias
            android:name="com.tawhid.exams.${alias}"
            android:enabled="${idx === 0 ? 'true' : 'false'}"
            android:exported="true"
            android:icon="@drawable/tawhid_icon_${num}"
            android:roundIcon="@drawable/tawhid_icon_${num}"
            android:label="@string/app_name"
            android:targetActivity="${mainActName}">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <meta-data
                android:name="android.app.shortcuts"
                android:resource="@xml/shortcuts" />
        </activity-alias>`).join('\n');

    const receiversXml = `
        <!-- NEON_TITAN_NATIVE_RECEIVERS -->
        <receiver
            android:name="com.tawhid.exams.TawhidReminderReceiver"
            android:exported="false" />

        <receiver
            android:name="com.tawhid.exams.TawhidBootReceiver"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>

        <receiver
            android:name="com.tawhid.exams.TawhidCompactWidget"
            android:label="مدرسة التوحيد — مصغّر"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_info_compact" />
        </receiver>

        <receiver
            android:name="com.tawhid.exams.TawhidMediumWidget"
            android:label="مدرسة التوحيد — تفاعلي"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_info_medium" />
        </receiver>

        <receiver
            android:name="com.tawhid.exams.TawhidDarkWidget"
            android:label="مدرسة التوحيد — ليلي 3D"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_info_dark" />
        </receiver>

        <receiver
            android:name="com.tawhid.exams.TawhidNotifActionReceiver"
            android:exported="false" />

        <receiver
            android:name="com.tawhid.exams.TawhidLightWidget"
            android:label="مدرسة التوحيد — نهاري نقي"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_info_light" />
        </receiver>

        <receiver
            android:name="com.tawhid.exams.TawhidTransparentWidget"
            android:label="مدرسة التوحيد — شفاف زجاجي"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_info_transparent" />
        </receiver>

        <receiver
            android:name="com.tawhid.exams.TawhidRemindersWidget"
            android:label="مدرسة التوحيد — التذكيرات"
            android:exported="true">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_info_reminders" />
        </receiver>`;

    xml = xml.replace(
      actMatch[0],
      cleanMainAct + '\n        <!-- NEON_TITAN_ALIASES_START -->' + aliasesXml + '\n        <!-- NEON_TITAN_ALIASES_END -->' + receiversXml
    );
    fs.writeFileSync(MANIFEST_PATH, xml, 'utf8');
  }
}

console.log('[NEON TITAN v4.0 ANDROID] Native injection complete: ' + copiedIcons + ' 3D launcher icons (activity-alias), 6 Android AppWidgetProviders, 4 NotificationChannels, VibratorManager+Amplitude, AudioManager/AudioFocus, & BootReceiver!');
