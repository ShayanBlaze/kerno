import { outputLines, succeeded } from "@/content/chapters/helpers";
import type { ChapterContent } from "@/types/curriculum";

const accessLog = `10.0.0.5 GET /index.html 200 5120
192.168.1.20 GET /login 200 1834
10.0.0.5 POST /login 302 412
203.0.113.9 GET /admin 403 199
10.0.0.5 GET /styles.css 200 2210
203.0.113.9 GET /admin 403 199
192.168.1.20 GET /dashboard 200 9021
203.0.113.9 GET /wp-login.php 404 153
203.0.113.9 GET /.env 404 153
198.51.100.7 GET /index.html 200 5120
203.0.113.9 GET /admin 403 199
10.0.0.5 GET /logo.png 200 18450
`;

const employees = `sara:dev:5200
reza:ops:4800
mina:dev:6100
kian:support:900
omid:sec:7300
neda:ops:5900
leila:sec:12500
arman:dev:4500
`;

export const chapter1032: ChapterContent = {
  objectiveId: "103.2",
  estimatedMinutes: 55,
  lesson: {
    intro: [
      "در لینوکس بخش بزرگی از اطلاعات سیستم متن ساده است: لاگ‌ها، فایل‌های پیکربندی، فهرست کاربران و خروجی بیشتر دستورها. کسی که بتواند متن را برش بدهد، مرتب کند و بشمارد، بدون هیچ ابزار گرافیکی می‌تواند از یک سرور سؤال بپرسد و جواب دقیق بگیرد.",
      "مدل ذهنی این فصل «خط تولید» است. هر فیلتر یک ایستگاه است که متن را از ورودی استاندارد (`stdin`) خط‌به‌خط می‌خواند، یک کار کوچک و مشخص روی آن انجام می‌دهد و نتیجه را روی خروجی استاندارد (`stdout`) می‌نویسد. علامت `|` خروجی یک ایستگاه را به ورودی ایستگاه بعدی وصل می‌کند.",
      "نکته‌ی مهم این است که فیلتر فایل اصلی را تغییر نمی‌دهد. شما روی یک جریان کار می‌کنید و تا وقتی خودتان خروجی را در فایلی ننویسید، داده‌ی اصلی دست‌نخورده می‌ماند. پس می‌توانید بدون ترس، pipeline را مرحله‌به‌مرحله بسازید و خروجی هر مرحله را ببینید.",
    ],
    sections: [
      {
        id: "streams",
        title: "جریان متنی و فلسفه‌ی فیلتر",
        paragraphs: [
          "هر پردازش سه جریان استاندارد دارد: `stdin` با شماره‌ی ۰، `stdout` با شماره‌ی ۱ و `stderr` با شماره‌ی ۲. لوله‌ی `|` فقط `stdout` را به دستور بعدی می‌برد؛ پیام‌های خطا همچنان روی صفحه می‌آیند مگر با `2>&1` آن‌ها را هم وارد لوله کنید.",
          "بیشتر فیلترها هم نام فایل می‌پذیرند و هم اگر نامی ندهید از `stdin` می‌خوانند. در بسیاری از آن‌ها `-` به جای نام فایل یعنی «همین‌جا ورودی استاندارد را بخوان».",
          "فلسفه‌ی UNIX می‌گوید هر ابزار یک کار را خوب انجام دهد و ابزارها با متن به هم وصل شوند. به همین دلیل به جای یک برنامه‌ی بزرگ گزارش‌گیری، چند دستور کوچک را کنار هم می‌گذارید.",
        ],
        sample: { title: "پرتکرارترین آدرس‌ها در یک لاگ", code: "cut -d' ' -f1 access.log | sort | uniq -c | sort -nr | head -n 3" },
      },
      {
        id: "viewing",
        title: "دیدن محتوا: cat، nl، head، tail و less",
        paragraphs: [
          "`cat` فایل‌ها را به ترتیب پشت سر هم چاپ می‌کند و نامش از concatenate می‌آید. `cat -A` نویسه‌های پنهان را آشکار می‌کند: Tab به شکل `^I`، پایان هر خط با `$` و خط‌پایان ویندوزی به شکل `^M$` دیده می‌شود.",
          "`nl` خط‌ها را شماره‌گذاری می‌کند و به‌طور پیش‌فرض خط‌های خالی را نمی‌شمارد. این رفتار با `cat -n` که همه‌ی خط‌ها را شماره می‌زند فرق دارد و با `nl -b a` همان رفتار را می‌گیرید.",
          "`head` و `tail` به‌طور پیش‌فرض ۱۰ خط اول و ۱۰ خط آخر را نشان می‌دهند. دقت کنید `tail -n 5` یعنی پنج خط آخر، اما `tail -n +5` یعنی از خط پنجم تا انتها.",
          "`less` برای فایل‌های بزرگ است: کل فایل را پیش از نمایش بارگذاری نمی‌کند و اجازه‌ی جابه‌جایی به جلو و عقب و جستجو می‌دهد. با `q` از آن خارج می‌شوید.",
        ],
        sample: { title: "نگاه کردن به فایل", code: "cat -A notes.txt\nnl -b a notes.txt\nhead -n 5 /etc/passwd\ntail -n +2 data.csv\nless /var/log/syslog" },
      },
      {
        id: "counting-cutting",
        title: "شمردن و برش ستونی: wc و cut",
        paragraphs: [
          "`wc` تعداد خط، کلمه و بایت را می‌شمارد. در GNU، `wc -l` در واقع نویسه‌های خط‌جدید را می‌شمارد؛ پس اگر آخرین خط با خط‌جدید تمام نشده باشد در شمارش نمی‌آید.",
          "`cut` از هر خط بخشی را برمی‌دارد: یا بر اساس فیلد (`-f`) با یک جداکننده (`-d`) یا بر اساس موقعیت نویسه (`-c`). جداکننده‌ی پیش‌فرض Tab است، نه فاصله.",
          "`-d` دقیقاً یک نویسه می‌پذیرد و دو فاصله‌ی پشت سر هم یعنی یک فیلد خالی. برای خروجی‌هایی که با چند فاصله تراز شده‌اند، اول فاصله‌ها را با `tr -s ' '` فشرده کنید. `cut` ترتیب فیلدها را هم عوض نمی‌کند؛ `-f3,1` همان `-f1,3` است.",
        ],
        sample: { title: "استخراج ستون", code: "cut -d: -f1,7 /etc/passwd\nps aux | tr -s ' ' | cut -d' ' -f1,2\nwc -l /etc/passwd" },
      },
      {
        id: "sorting",
        title: "مرتب‌سازی: sort",
        paragraphs: [
          "`sort` به‌طور پیش‌فرض متن را نویسه‌به‌نویسه مقایسه می‌کند؛ برای همین `10` پیش از `9` می‌آید. با `-n` مقدار عددی ابتدای کلید مقایسه می‌شود و با `-h` اندازه‌هایی مانند `900K` و `2G` درست مرتب می‌شوند.",
          "با `-t` جداکننده‌ی فیلد و با `-k` کلید مرتب‌سازی را تعیین می‌کنید. `-k3,3` یعنی فقط فیلد سوم؛ اما `-k3` یعنی از ابتدای فیلد سوم تا آخر خط. برای مرتب‌سازی دقیق، ابتدا و انتهای کلید را مشخص کنید.",
          "می‌توان چند کلید پشت هم داد، مثل `-k2,2 -k3,3nr`: اول بر اساس فیلد دوم و در صورت برابری، بر اساس فیلد سوم به صورت عددی و نزولی.",
          "ترتیب متنی به locale وابسته است. اگر به ترتیب دقیق بایتی و تکرارپذیر نیاز دارید، از `LC_ALL=C sort` استفاده کنید.",
        ],
        sample: { title: "مرتب‌سازی بر اساس ستون", code: "sort -t: -k3,3n /etc/passwd\nsort -t: -k2,2 -k3,3nr employees.txt\ndu -sh /var/* | sort -h" },
      },
      {
        id: "uniq",
        title: "تکراری‌ها: چرا sort | uniq",
        paragraphs: [
          "`uniq` فقط خط‌های تکراریِ پشت سر هم را می‌بیند. اگر دو خط یکسان با فاصله از هم آمده باشند، هر دو باقی می‌مانند. برای همین تقریباً همیشه پیش از آن `sort` اجرا می‌شود تا خط‌های یکسان کنار هم قرار بگیرند.",
          "`uniq -c` تعداد هر گروه را جلوی خط می‌نویسد، `-d` فقط خط‌هایی را نشان می‌دهد که تکرار شده‌اند و `-u` فقط خط‌هایی را که هیچ تکراری ندارند.",
          "`sort -u` با `uniq -u` یکی نیست: اولی از هر مقدار یک نسخه نگه می‌دارد، دومی هر مقدارِ تکرارشده را کاملاً کنار می‌گذارد.",
        ],
        sample: { title: "سه رفتار متفاوت", code: "sort ips.txt | uniq -c\nsort ips.txt | uniq -d\nsort ips.txt | uniq -u" },
      },
      {
        id: "transform",
        title: "تبدیل و ترکیب: tr، paste و split",
        paragraphs: [
          "`tr` نویسه‌ها را ترجمه، حذف یا فشرده می‌کند. دو ویژگی آن را به خاطر بسپارید: فقط از `stdin` می‌خواند و نام فایل نمی‌گیرد، و با تک‌تک نویسه‌ها کار می‌کند نه با کلمه‌ها. `tr 'cat' 'dog'` کلمه‌ی cat را عوض نمی‌کند؛ هر `c` را `d`، هر `a` را `o` و هر `t` را `g` می‌کند.",
          "`paste` خط‌های متناظر چند فایل را کنار هم می‌چیند (جداکننده‌ی پیش‌فرض Tab) و با `-s` همه‌ی خط‌های یک فایل را در یک خط جمع می‌کند.",
          "`split` برعکس `cat` عمل می‌کند: یک فایل بزرگ را به قطعه‌هایی با نام‌های پشت سر هم مانند `part_aa` و `part_ab` می‌شکند. با `cat part_*` دوباره فایل اصلی را می‌سازید.",
        ],
        sample: { title: "تبدیل، ترکیب و تکه‌تکه کردن", code: "echo $PATH | tr ':' '\\n'\ntr -d '\\r' < windows.txt > unix.txt\npaste -d, names.txt scores.txt\nsplit -l 1000 access.log part_\ncat part_* > rebuilt.log" },
      },
      {
        id: "sed",
        title: "ویرایش جریانی: sed",
        paragraphs: [
          "`sed` متن را خط‌به‌خط می‌خواند، دستورهای ویرایشی را روی هر خط اعمال می‌کند و نتیجه را چاپ می‌کند. پرکاربردترین دستور آن جایگزینی است: `s/old/new/`.",
          "بدون پرچم `g` فقط اولین مورد در هر خط عوض می‌شود؛ `s/old/new/g` همه‌ی موارد را عوض می‌کند. اگر متن شما `/` دارد، می‌توانید جداکننده‌ی دیگری مانند `|` انتخاب کنید.",
          "دستور `d` خط را حذف می‌کند و می‌توان پیش از آن شماره‌ی خط یا الگو گذاشت: `1d` خط اول، `$d` خط آخر و `/^#/d` خط‌هایی که با `#` شروع می‌شوند. فایل تنها وقتی تغییر می‌کند که `-i` بدهید.",
        ],
        sample: { title: "جایگزینی و حذف", code: "sed 's/http:/https:/g' urls.txt\nsed 's|/var/www|/srv/www|g' site.conf\nsed '/^#/d' /etc/services | head\nsed -i.bak 's/DEBUG/INFO/g' app.conf" },
      },
      {
        id: "binary-compressed",
        title: "فایل فشرده و محتوای خام: zcat و od",
        paragraphs: [
          "لاگ‌های چرخانده‌شده معمولاً فشرده‌اند. `zcat`، `bzcat` و `xzcat` به ترتیب فایل‌های `.gz`، `.bz2` و `.xz` را روی `stdout` باز می‌کنند، بدون اینکه فایل روی دیسک تغییر کند یا فایل موقتی بسازید.",
          "`od` محتوای خام فایل را به صورت عددی نشان می‌دهد؛ پیش‌فرض آن مبنای هشت (octal) است. `od -c` نویسه‌ها و دنباله‌هایی مانند `\\n` را نشان می‌دهد و `od -A x -t x1` بایت‌ها را تک‌تک در مبنای شانزده چاپ می‌کند.",
        ],
        sample: { title: "خواندن بدون باز کردن", code: "zcat access.log.2.gz | head\nbzcat dump.sql.bz2 | wc -l\nxzcat archive.log.xz | tail\nod -c notes.txt" },
      },
      {
        id: "checksums",
        title: "بررسی یکپارچگی با checksum",
        paragraphs: [
          "`md5sum`، `sha256sum` و `sha512sum` از محتوای فایل یک اثر انگشت با طول ثابت می‌سازند (به ترتیب ۳۲، ۶۴ و ۱۲۸ رقم شانزده‌تایی). اگر حتی یک بایت عوض شود، مقدار کاملاً تغییر می‌کند.",
          "خروجی این دستورها را می‌توان در فایل ذخیره و بعداً با `-c` بررسی کرد. نتیجه برای هر فایل `OK` یا `FAILED` است.",
          "MD5 دیگر در برابر ساخت عمدی برخورد امن نیست و فقط برای تشخیص خرابی تصادفی مناسب است. همچنین checksum به‌تنهایی اصالت را ثابت نمی‌کند؛ باید مقدار مرجع را از منبعی مطمئن یا همراه امضای دیجیتال گرفته باشید.",
        ],
        sample: { title: "ساخت و بررسی", code: "sha256sum debian.iso > debian.iso.sha256\nsha256sum -c debian.iso.sha256\nmd5sum notes.txt" },
      },
    ],
    commands: [
      {
        command: "cat",
        syntax: "cat [-nbsA] [file...]",
        summary: "فایل‌ها یا ورودی استاندارد را به ترتیب چاپ و به هم متصل می‌کند.",
        flags: [
          { flag: "-n", desc: "همه‌ی خط‌ها را شماره می‌زند." },
          { flag: "-b", desc: "فقط خط‌های غیرخالی را شماره می‌زند." },
          { flag: "-s", desc: "چند خط خالیِ پشت سر هم را به یکی کاهش می‌دهد." },
          { flag: "-A", desc: "Tab، پایان خط و نویسه‌های کنترلی را آشکار می‌کند." },
        ],
        example: { code: "cat header.txt body.txt > page.txt\ncat -A script.sh" },
      },
      {
        command: "nl",
        syntax: "nl [-b style] [-s sep] [file...]",
        summary: "خط‌ها را شماره‌گذاری می‌کند.",
        flags: [
          { flag: "-b t", desc: "فقط خط‌های غیرخالی را شماره می‌زند؛ رفتار پیش‌فرض." },
          { flag: "-b a", desc: "همه‌ی خط‌ها را شماره می‌زند." },
          { flag: "-s STR", desc: "رشته‌ی جداکننده‌ی شماره و متن؛ پیش‌فرض Tab." },
          { flag: "-w N", desc: "پهنای ستون شماره." },
        ],
        example: { code: "nl /etc/hosts\nnl -b a -s ': ' notes.txt" },
      },
      {
        command: "head",
        syntax: "head [-n N | -c N] [file...]",
        summary: "ابتدای فایل را نشان می‌دهد.",
        flags: [
          { flag: "-n N", desc: "تعداد خط؛ پیش‌فرض ۱۰. شکل کوتاه `-N` هم پذیرفته می‌شود." },
          { flag: "-n -N", desc: "همه‌ی خط‌ها به جز `N` خط آخر." },
          { flag: "-c N", desc: "تعداد بایت." },
        ],
        example: { code: "head -n 3 /etc/passwd\nhead -c 16 notes.txt" },
      },
      {
        command: "tail",
        syntax: "tail [-n N | -c N] [-fF] [file...]",
        summary: "انتهای فایل را نشان می‌دهد و می‌تواند رشد آن را دنبال کند.",
        flags: [
          { flag: "-n N", desc: "`N` خط آخر." },
          { flag: "-n +N", desc: "از خط `N` تا انتها." },
          { flag: "-f", desc: "خط‌های تازه را همزمان با نوشته شدن نشان می‌دهد." },
          { flag: "-F", desc: "فایل را با نامش دنبال می‌کند؛ پس از log rotation هم کار را ادامه می‌دهد." },
        ],
        example: { code: "tail -n 20 /var/log/syslog\ntail -F /var/log/syslog" },
      },
      {
        command: "wc",
        syntax: "wc [-lwcmL] [file...]",
        summary: "خط، کلمه، بایت و نویسه را می‌شمارد.",
        flags: [
          { flag: "-l", desc: "تعداد خط." },
          { flag: "-w", desc: "تعداد کلمه." },
          { flag: "-c", desc: "تعداد بایت." },
          { flag: "-m", desc: "تعداد نویسه؛ برای متن UTF-8 با تعداد بایت فرق دارد." },
          { flag: "-L", desc: "طول بلندترین خط." },
        ],
        example: { code: "wc /etc/passwd\nwc -l < /etc/passwd" },
      },
      {
        command: "cut",
        syntax: "cut (-f list [-d delim] | -c list) [file...]",
        summary: "از هر خط فیلدها یا موقعیت‌های مشخص را برمی‌دارد.",
        flags: [
          { flag: "-d C", desc: "جداکننده‌ی تک‌نویسه‌ای؛ پیش‌فرض Tab." },
          { flag: "-f LIST", desc: "شماره‌ی فیلدها، مانند `1,3` یا `2-4` یا `3-`." },
          { flag: "-c LIST", desc: "موقعیت نویسه‌ها؛ در GNU فعلی مانند `-b` بایتی رفتار می‌کند." },
          { flag: "-s", desc: "خط‌های بدون جداکننده را چاپ نمی‌کند." },
        ],
        example: { code: "cut -d: -f1,3 /etc/passwd\ncut -c1-10 /var/log/syslog" },
      },
      {
        command: "sort",
        syntax: "sort [-nrufh] [-t sep] [-k start[,end]] [-o file] [file...]",
        summary: "خط‌ها را بر اساس کل خط یا کلیدهای مشخص مرتب می‌کند.",
        flags: [
          { flag: "-n", desc: "مقایسه‌ی عددی." },
          { flag: "-r", desc: "ترتیب معکوس." },
          { flag: "-u", desc: "از خط‌هایی با کلید برابر فقط یکی را نگه می‌دارد." },
          { flag: "-t C", desc: "جداکننده‌ی فیلد." },
          { flag: "-k F,G", desc: "کلید از فیلد `F` تا `G`؛ حرف‌های `n` و `r` را می‌توان به همان کلید چسباند." },
          { flag: "-h", desc: "مقایسه‌ی اندازه‌های خوانا مانند `10M` و `1G`." },
          { flag: "-o FILE", desc: "خروجی را در فایل می‌نویسد؛ حتی اگر همان فایل ورودی باشد امن است." },
        ],
        example: { code: "sort -t: -k3,3nr /etc/passwd\nsort -u -o names.txt names.txt" },
      },
      {
        command: "uniq",
        syntax: "uniq [-cdui] [input [output]]",
        summary: "خط‌های تکراریِ مجاور را ادغام یا گزارش می‌کند.",
        flags: [
          { flag: "-c", desc: "تعداد تکرار را جلوی هر خط می‌نویسد." },
          { flag: "-d", desc: "فقط خط‌های تکرارشده، از هر گروه یک بار." },
          { flag: "-u", desc: "فقط خط‌های بدون تکرار." },
          { flag: "-i", desc: "بزرگی و کوچکی حروف را نادیده می‌گیرد." },
        ],
        example: { code: "sort users.txt | uniq -c | sort -nr" },
      },
      {
        command: "tr",
        syntax: "tr [-cds] set1 [set2]",
        summary: "نویسه‌های ورودی استاندارد را ترجمه، حذف یا فشرده می‌کند.",
        flags: [
          { flag: "-d", desc: "نویسه‌های مجموعه‌ی اول را حذف می‌کند." },
          { flag: "-s", desc: "تکرار پشت سر هم یک نویسه را به یکی کاهش می‌دهد." },
          { flag: "-c", desc: "مکمل مجموعه‌ی اول را در نظر می‌گیرد." },
          { flag: "[:upper:]", desc: "کلاس حروف بزرگ؛ کلاس‌های `[:lower:]`، `[:digit:]` و `[:space:]` هم هستند." },
        ],
        example: { code: "tr '[:lower:]' '[:upper:]' < names.txt\ntr -cd '[:digit:]' < order.txt" },
      },
      {
        command: "paste",
        syntax: "paste [-s] [-d list] [file...]",
        summary: "خط‌های فایل‌ها را ستونی کنار هم می‌گذارد.",
        flags: [
          { flag: "-d LIST", desc: "جداکننده یا جداکننده‌های ستون‌ها." },
          { flag: "-s", desc: "خط‌های هر فایل را در یک خط پشت سر هم می‌چیند." },
        ],
        example: { code: "paste names.txt phones.txt\npaste -s -d, names.txt" },
      },
      {
        command: "split",
        syntax: "split [-l lines | -b size | -n chunks] [-d] [file [prefix]]",
        summary: "فایل را به چند قطعه تقسیم می‌کند؛ پیش‌فرض هر قطعه ۱۰۰۰ خط و پیشوند `x` است.",
        flags: [
          { flag: "-l N", desc: "`N` خط در هر قطعه." },
          { flag: "-b SIZE", desc: "اندازه‌ی هر قطعه، مانند `100M`." },
          { flag: "-n N", desc: "تقسیم به `N` قطعه." },
          { flag: "-d", desc: "پسوند عددی به جای حرفی." },
        ],
        example: { code: "split -b 100M backup.tar chunk_\ncat chunk_* > backup.tar" },
      },
      {
        command: "od",
        syntax: "od [-A radix] [-t type] [-c] [-N bytes] [file...]",
        summary: "محتوای خام فایل را در مبنای هشت، شانزده یا به صورت نویسه نمایش می‌دهد.",
        flags: [
          { flag: "-c", desc: "نمایش نویسه‌ها و دنباله‌های کنترلی." },
          { flag: "-t x1", desc: "هر بایت به صورت جداگانه در مبنای شانزده." },
          { flag: "-A x", desc: "آدرس‌ها در مبنای شانزده؛ `-A n` آدرس را حذف می‌کند." },
          { flag: "-N N", desc: "فقط `N` بایت اول." },
        ],
        example: { code: "od -c notes.txt\nod -A x -t x1 -N 16 /bin/ls" },
      },
      {
        command: "less",
        syntax: "less [-NSiF] [file...]",
        summary: "متن را صفحه‌به‌صفحه و با امکان جستجو نمایش می‌دهد.",
        flags: [
          { flag: "-N", desc: "شماره‌ی خط‌ها را نشان می‌دهد." },
          { flag: "-S", desc: "خط‌های بلند را نمی‌شکند." },
          { flag: "/pattern", desc: "جستجو رو به جلو؛ `?pattern` رو به عقب و `n` مورد بعدی." },
          { flag: "g / G", desc: "پرش به ابتدا و انتهای فایل." },
          { flag: "F", desc: "دنبال کردن خط‌های تازه، مانند `tail -f`." },
        ],
        example: { code: "less -N /var/log/syslog" },
      },
      {
        command: "sed",
        syntax: "sed [-nE] [-i[suffix]] 'script' [file...]",
        summary: "دستورهای ویرایشی را روی جریان متن اعمال می‌کند.",
        flags: [
          { flag: "s/a/b/g", desc: "همه‌ی رخدادهای `a` در هر خط را با `b` جایگزین می‌کند." },
          { flag: "/re/d", desc: "خط‌های مطابق الگو را حذف می‌کند." },
          { flag: "-n ... p", desc: "فقط خط‌هایی که صریح با `p` خواسته‌اید چاپ می‌شوند." },
          { flag: "-E", desc: "عبارت منظم توسعه‌یافته." },
          { flag: "-i.bak", desc: "فایل را در جا ویرایش و نسخه‌ی پشتیبان با پسوند `.bak` می‌سازد." },
        ],
        example: { code: "sed -n '2,4p' data.txt\nsed '1d;$d' report.txt" },
      },
      {
        command: "zcat / bzcat / xzcat",
        syntax: "zcat file.gz  |  bzcat file.bz2  |  xzcat file.xz",
        summary: "فایل فشرده را باز کرده و روی خروجی استاندارد می‌نویسد.",
        flags: [
          { flag: "zcat", desc: "برای `gzip`؛ معادل `gzip -dc`." },
          { flag: "bzcat", desc: "برای `bzip2`؛ معادل `bzip2 -dc`." },
          { flag: "xzcat", desc: "برای `xz`؛ معادل `xz -dc`." },
        ],
        example: { code: "zcat app.log.1.gz | grep ERROR\nxzcat app.log.2.xz | wc -l" },
      },
      {
        command: "md5sum / sha256sum / sha512sum",
        syntax: "sha256sum [file...]  |  sha256sum -c sumfile",
        summary: "checksum محتوای فایل را می‌سازد یا بررسی می‌کند.",
        flags: [
          { flag: "-c", desc: "فهرست checksumها را می‌خواند و هر فایل را بررسی می‌کند." },
          { flag: "--quiet", desc: "در حالت بررسی، برای فایل‌های سالم پیامی چاپ نمی‌کند." },
          { flag: "--ignore-missing", desc: "فایل‌های موجود در فهرست ولی غایب را نادیده می‌گیرد." },
        ],
        example: { code: "sha512sum *.iso > SHA512SUMS\nsha512sum -c SHA512SUMS" },
      },
    ],
    configFiles: [
      { path: "/etc/passwd", desc: "فهرست کاربران با هفت فیلد جداشده با `:`؛ تمرین کلاسیک `cut` و `sort -t:`." },
      { path: "/var/log/syslog", desc: "لاگ عمومی سیستم در توزیع‌های خانواده‌ی Debian (وقتی `rsyslog` فعال است)." },
      { path: "/etc/services", desc: "نگاشت نام سرویس به شماره‌ی پورت و پروتکل." },
      { path: "/dev/stdin", desc: "نام فایلیِ ورودی استاندارد پردازش جاری." },
      { path: "/dev/stdout", desc: "نام فایلیِ خروجی استاندارد؛ برای ابزارهایی که حتماً نام فایل می‌خواهند." },
      { path: "/dev/null", desc: "سیاه‌چاله‌ی داده؛ هر چه در آن بنویسید دور ریخته می‌شود." },
    ],
    examTips: [
      "`uniq` فقط خط‌های مجاور را مقایسه می‌کند؛ در گزینه‌های آزمون معمولاً `sort | uniq` پاسخ درست است.",
      "`tr` نام فایل نمی‌گیرد؛ شکل درست `tr a b < file` یا `cat file | tr a b` است.",
      "جداکننده‌ی پیش‌فرض `cut` و `paste` نویسه‌ی Tab است.",
      "`nl` خط خالی را شماره نمی‌زند ولی `cat -n` می‌زند.",
      "`tail -n +N` یعنی شروع از خط `N`، نه `N` خط آخر.",
      "هر قالب فشرده ابزار خودش را دارد: `.gz` با `zcat`، `.bz2` با `bzcat` و `.xz` با `xzcat`.",
    ],
    pitfalls: [
      "مرتب کردن عدد بدون `-n`: ترتیب `100` و `20` و `3` متنی می‌شود، نه عددی.",
      "نوشتن `sort file > file`: خود Shell پیش از اجرای `sort` فایل را خالی می‌کند. از `sort -o file file` استفاده کنید.",
      "دادن `-k2` به جای `-k2,2` و بی‌خبری از اینکه کلید تا آخر خط ادامه دارد.",
      "انتظار اینکه `cut -d' '` چند فاصله‌ی پشت سر هم را یک جداکننده بداند.",
      "تصور اینکه `tr 'old' 'new'` کلمه جایگزین می‌کند؛ برای رشته از `sed` استفاده کنید.",
      "فراموش کردن پرچم `g` در `sed` و تعجب از اینکه فقط اولین مورد هر خط عوض شده است.",
    ],
  },
  lab: {
    briefing: "تیم عملیات از شما گزارشی از لاگ وب‌سرور و فهرست حقوق می‌خواهد. داده‌ها در `~/logs/access.log` (ستون‌ها: IP، متد، مسیر، کد وضعیت، حجم) و `~/data/employees.csv` (ستون‌ها: نام، بخش، حقوق با جداکننده‌ی `:`) هستند. شبیه‌ساز فقط بخشی از دستورها و گزینه‌های این فصل را دارد؛ `sed`، `less`، `paste`، `split`، `od` و ابزارهای فشرده‌سازی و checksum را روی یک لینوکس واقعی تمرین کنید.",
    initialDirectory: "/home/student",
    environment: {
      HOME: "/home/student",
      USER: "student",
      SHELL: "/bin/bash",
      PATH: "/usr/local/bin:/usr/bin:/bin",
      PWD: "/home/student",
      LANG: "en_US.UTF-8",
    },
    initialFiles: {
      "/home/student/logs/access.log": accessLog,
      "/home/student/data/employees.csv": employees,
      "/home/student/reports": { directory: true },
    },
    missions: [
      {
        id: "103.2-m1",
        title: "پرترافیک‌ترین IP را پیدا کنید",
        prompt: "با یک pipeline تعداد درخواست‌های هر IP را در `logs/access.log` بشمارید و نتیجه را از بیشترین به کمترین مرتب کنید.",
        hint: "ابتدا ستون اول را با `cut -d' ' -f1` جدا کنید، سپس `sort`، بعد `uniq -c` و در آخر یک `sort` عددی و معکوس.",
        xpReward: 40,
        sampleSolution: "cut -d' ' -f1 logs/access.log | sort | uniq -c | sort -nr",
        validate: (attempt) =>
          succeeded(attempt, "sort").some((command) => {
            const lines = outputLines(command.stdout);
            return lines.length === 4 && /^\s*5\s+203\.0\.113\.9$/.test(lines[0]) && /^\s*1\s+198\.51\.100\.7$/.test(lines[3]);
          }),
      },
      {
        id: "103.2-m2",
        title: "سه حقوق بالاتر",
        prompt: "نام سه کارمند با بیشترین حقوق در `data/employees.csv` را، به ترتیب از بیشترین و هر نام در یک خط، در فایل `reports/top3.txt` ذخیره کنید.",
        hint: "`sort -t:` را با کلید عددی و نزولی روی فیلد سوم اجرا کنید، سپس `head` و `cut`، و خروجی را با `>` در فایل بنویسید.",
        xpReward: 40,
        sampleSolution: "sort -t: -k3,3nr data/employees.csv | head -n 3 | cut -d: -f1 > reports/top3.txt",
        validate: (attempt) =>
          succeeded(attempt, "sort").length > 0 &&
          attempt.state.vfs.readFile("/home/student/reports/top3.txt") === "leila\nomid\nmina\n",
      },
      {
        id: "103.2-m3",
        title: "فهرست تمیز بخش‌ها",
        prompt: "نام بخش‌های موجود در `data/employees.csv` را بدون تکرار، مرتب‌شده، با حروف بزرگ و شماره‌گذاری‌شده نمایش دهید.",
        hint: "فیلد دوم را جدا کنید، با `sort -u` یکتا کنید، با `tr 'a-z' 'A-Z'` بزرگ کنید و خروجی را به `nl` بدهید.",
        xpReward: 40,
        sampleSolution: "cut -d: -f2 data/employees.csv | sort -u | tr 'a-z' 'A-Z' | nl",
        validate: (attempt) =>
          succeeded(attempt, "tr").length > 0 &&
          succeeded(attempt, "nl").some(
            (command) =>
              outputLines(command.stdout)
                .map((line) => line.replace(/^\s*\d+\s+/, ""))
                .join(",") === "DEV,OPS,SEC,SUPPORT",
          ),
      },
    ],
  },
  flashcards: [
    { id: "103.2-fc-1", tag: "uniq", front: "چرا معمولاً پیش از `uniq` باید `sort` اجرا شود؟", back: "چون `uniq` فقط خط‌های یکسانِ پشت سر هم را تشخیص می‌دهد.", commandExample: "sort ips.txt | uniq -c" },
    { id: "103.2-fc-2", tag: "sort", front: "چطور `/etc/passwd` را بر اساس UID به صورت عددی مرتب می‌کنید؟", back: "جداکننده‌ی `:` و کلید عددی روی فیلد سوم.", commandExample: "sort -t: -k3,3n /etc/passwd" },
    { id: "103.2-fc-3", tag: "cut", front: "جداکننده‌ی پیش‌فرض `cut -f` چیست؟", back: "نویسه‌ی Tab؛ برای هر جداکننده‌ی دیگر باید `-d` بدهید.", commandExample: "cut -d: -f1 /etc/passwd" },
    { id: "103.2-fc-4", tag: "tr", front: "چطور نویسه‌های `CR` فایل ویندوزی را حذف می‌کنید؟", back: "با `tr -d` و ورودی استاندارد؛ `tr` نام فایل نمی‌گیرد.", commandExample: "tr -d '\\r' < in.txt > out.txt" },
    { id: "103.2-fc-5", tag: "tail", front: "تفاوت `tail -n 3` و `tail -n +3` چیست؟", back: "اولی سه خط آخر؛ دومی از خط سوم تا انتها.", commandExample: "tail -n +2 data.csv" },
    { id: "103.2-fc-6", tag: "nl", front: "`nl` و `cat -n` با خط خالی چه می‌کنند؟", back: "`nl` به‌طور پیش‌فرض آن را شماره نمی‌زند، `cat -n` می‌زند. `nl -b a` همه را شماره می‌زند.", commandExample: "nl -b a notes.txt" },
    { id: "103.2-fc-7", tag: "sed", front: "چطور همه‌ی رخدادهای `foo` را در خروجی با `bar` جایگزین می‌کنید؟", back: "دستور جایگزینی `sed` با پرچم `g`.", commandExample: "sed 's/foo/bar/g' file.txt" },
    { id: "103.2-fc-8", tag: "فشرده‌سازی", front: "محتوای یک لاگ `.xz` را بدون ساختن فایل بازشده چطور می‌خوانید؟", back: "با `xzcat`؛ برای `.gz` از `zcat` و برای `.bz2` از `bzcat` استفاده می‌شود.", commandExample: "xzcat app.log.xz | less" },
    { id: "103.2-fc-9", tag: "checksum", front: "چطور سلامت فایل دانلودشده را با فهرست SHA-256 بررسی می‌کنید؟", back: "با گزینه‌ی `-c`؛ نتیجه `OK` یا `FAILED` است.", commandExample: "sha256sum -c SHA256SUMS" },
    { id: "103.2-fc-10", tag: "od", front: "برای دیدن بایت‌ها و نویسه‌های پنهان یک فایل چه ابزاری دارید؟", back: "`od`؛ گزینه‌ی `-c` نویسه‌ها و `-t x1` بایت‌ها را نشان می‌دهد.", commandExample: "od -c file.txt" },
  ],
  interviewQuestions: [
    {
      id: "103.2-iv-1",
      type: "interview",
      difficulty: "مقدماتی",
      question: "تفاوت `sort -u`، `sort | uniq -d` و `sort | uniq -u` چیست؟",
      answer: [
        "`sort -u` از هر مقدار دقیقاً یک نسخه برمی‌گرداند.",
        "`uniq -d` فقط مقدارهایی را نشان می‌دهد که بیش از یک بار آمده‌اند.",
        "`uniq -u` فقط مقدارهایی را نشان می‌دهد که دقیقاً یک بار آمده‌اند.",
        "هر دو شکل `uniq` به ورودی مرتب نیاز دارند، چون فقط خط‌های مجاور مقایسه می‌شوند.",
      ],
      keyTakeaway: "`-u` در `sort` یعنی یکتاسازی؛ در `uniq` یعنی فقط بی‌تکرارها.",
    },
    {
      id: "103.2-iv-2",
      type: "scenario",
      difficulty: "متوسط",
      question: "گزارش حجم دایرکتوری‌ها با `du -sh * | sort -n` ترتیب نادرستی دارد و `900K` بالاتر از `2G` آمده است. مشکل چیست؟",
      answer: [
        "`-n` فقط عدد ابتدای خط را می‌خواند و پسوند `K`، `M` و `G` را نادیده می‌گیرد؛ پس `900` از `2` بزرگ‌تر است.",
        "از `sort -h` استفاده کنید که پسوندهای خوانا را می‌فهمد: `du -sh * | sort -h`.",
        "راه دیگر این است که اندازه را با یک واحد ثابت بگیرید (`du -sk *`) و سپس `sort -n` بزنید.",
        "پیش از تحویل گزارش چند ردیف را دستی مقایسه کنید؛ خروجی مرتب‌سازیِ غلط خطایی چاپ نمی‌کند.",
      ],
      keyTakeaway: "خروجی `-h` دستورها را با `sort -h` مرتب کنید.",
    },
    {
      id: "103.2-iv-3",
      type: "scenario",
      difficulty: "متوسط",
      question: "اسکریپتی که همکارتان از ویندوز فرستاده با خطای `/bin/bash^M: bad interpreter` اجرا نمی‌شود. چگونه تشخیص می‌دهید و رفع می‌کنید؟",
      answer: [
        "نشانه‌ی `^M` یعنی خط‌ها به جای `LF` با `CRLF` تمام می‌شوند.",
        "با `cat -A script.sh` پایان خط‌ها را ببینید؛ `^M$` فرضیه را تأیید می‌کند. `od -c` هم `\\r \\n` را نشان می‌دهد.",
        "نسخه‌ی تمیز بسازید: `tr -d '\\r' < script.sh > script.unix.sh`. خروجی را مستقیم روی همان فایل ورودی ننویسید.",
        "مجوز اجرای فایل جدید را با `chmod +x` بدهید و منشأ مشکل (تنظیم ویرایشگر یا Git) را هم اصلاح کنید.",
      ],
      keyTakeaway: "خطای عجیب در اسکریپت ویندوزی را اول با `cat -A` بررسی کنید.",
    },
    {
      id: "103.2-iv-4",
      type: "scenario",
      difficulty: "پیشرفته",
      question: "وب‌سرور زیر بار غیرعادی است و باید ده IP پرتکرار امروز و روزهای قبل را از `access.log` و نسخه‌های `.gz` آن بیرون بکشید. چه می‌کنید؟",
      answer: [
        "قالب لاگ را با `head -n 3 access.log` بررسی کنید تا بدانید IP در کدام ستون است.",
        "با `zcat -f access.log*` همه‌ی فایل‌ها را در یک جریان بخوانید؛ `-f` فایل فشرده‌نشده را هم همان‌طور عبور می‌دهد.",
        "pipeline را بسازید: `zcat -f access.log* | cut -d' ' -f1 | sort | uniq -c | sort -nr | head`.",
        "پیش از مسدود کردن، بررسی کنید IP پرتکرار متعلق به load balancer، ابزار پایش یا شبکه‌ی داخلی خودتان نباشد و مسیرهای درخواستی آن را هم ببینید.",
      ],
      keyTakeaway: "الگوی طلایی گزارش‌گیری: برش، `sort`، `uniq -c`، `sort -nr`، `head`.",
    },
  ],
  goldenSummary: {
    keyCommands: [
      { cmd: "cut -d: -f1 file", desc: "برداشتن فیلد اول" },
      { cmd: "sort -t: -k3,3n file", desc: "مرتب‌سازی عددی بر اساس فیلد سوم" },
      { cmd: "sort file | uniq -c", desc: "شمارش تکرار هر خط" },
      { cmd: "tr -s ' '", desc: "فشرده کردن فاصله‌های پشت سر هم" },
      { cmd: "tail -n +2 file", desc: "حذف سطر عنوان" },
      { cmd: "nl -b a file", desc: "شماره‌گذاری همه‌ی خط‌ها" },
      { cmd: "sed 's/a/b/g' file", desc: "جایگزینی همه‌ی موارد" },
      { cmd: "zcat file.gz", desc: "خواندن فایل فشرده" },
      { cmd: "sha256sum -c sums", desc: "بررسی یکپارچگی" },
    ],
    examTraps: [
      "`uniq` بدون `sort` تکراری‌های دور از هم را نمی‌بیند.",
      "بدون `-n` ترتیب عددی به دست نمی‌آید.",
      "`cut -d` فقط یک نویسه می‌پذیرد.",
      "`tr` با نویسه کار می‌کند، نه کلمه، و نام فایل نمی‌گیرد.",
    ],
    quickRecap: [
      "فیلتر از `stdin` می‌خواند و روی `stdout` می‌نویسد.",
      "فایل اصلی تغییر نمی‌کند مگر خودتان خروجی را ذخیره کنید.",
      "برای دیدن از `cat`، `head`، `tail` و `less` و برای برش از `cut` استفاده کنید.",
      "گزارش تکرار یعنی `sort | uniq -c | sort -nr`.",
      "checksum تغییر محتوا را آشکار می‌کند.",
    ],
  },
};
