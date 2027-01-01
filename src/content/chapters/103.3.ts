import { outputLines, succeeded } from "@/content/chapters/helpers";
import type { ChapterContent } from "@/types/curriculum";

const workspace = "/home/student/workspace";
const appConf = "port=8080\nlog_level=info\n";
const serverLog = "INFO server started\nERROR database timeout\n";
const debugLog = "DEBUG cache warmed\n";
const mainPy = "from utils.helpers import greet\n\nprint(greet())\n";
const helpersPy = "def greet():\n    return \"kerno\"\n";

function tarFlags(words: readonly string[]): string {
  return words.filter((word, index) => !word.startsWith("--") && (index === 0 || word.startsWith("-"))).join("");
}

function createsGzipArchive(line: string): boolean {
  return line.split(/&&|\|\||;|\|/).some((segment) => {
    const words = segment.trim().split(/\s+/);
    if (words[0] !== "tar") return false;
    const flags = tarFlags(words.slice(1));
    return flags.includes("c") && flags.includes("z");
  });
}

export const chapter1033: ChapterContent = {
  objectiveId: "103.3",
  estimatedMinutes: 65,
  lesson: {
    intro: [
      "در لینوکس همه‌ی فایل‌ها در یک درخت واحد قرار دارند که از `/` شروع می‌شود. دیسک‌ها و پارتیشن‌ها هم شاخه‌هایی از همین درخت‌اند، نه حرف‌های جداگانه‌ای مانند `C:` و `D:`.",
      "مدل ذهنی درست این است: نام فایل خودِ فایل نیست. داده و مشخصات هر فایل در ساختاری به نام inode نگه داشته می‌شود و دایرکتوری فقط جدولی است که نام‌ها را به inodeها وصل می‌کند. با همین تصویر روشن می‌شود که چرا تغییر نام در یک فایل‌سیستم آنی است و چرا پاک کردن فایل بیشتر «برداشتن یک نام» است.",
      "خط فرمان سطل زباله ندارد و بیشتر دستورهای این فصل بی‌سؤال عمل می‌کنند. عادت حرفه‌ای این است که پیش از عملیات خطرناک، با `ls` یا `find` ببینید دقیقاً روی چه چیزهایی کار خواهید کرد.",
    ],
    sections: [
      {
        id: "listing",
        title: "دیدن فایل‌ها: ls و file",
        paragraphs: [
          "`ls -l` برای هر مورد نوع و مجوزها، تعداد لینک، مالک، گروه، اندازه، زمان آخرین تغییر و نام را نشان می‌دهد. نویسه‌ی اول سطر نوع است: `-` فایل معمولی، `d` دایرکتوری، `l` لینک نمادین، `c` و `b` دستگاه نویسه‌ای و بلوکی، `p` لوله‌ی نام‌دار و `s` سوکت.",
          "فایل‌هایی که نامشان با `.` شروع می‌شود پنهان‌اند و تنها با `-a` دیده می‌شوند. برای دیدن مشخصات خود یک دایرکتوری، نه محتوای آن، از `ls -ld` استفاده کنید.",
          "لینوکس نوع فایل را از پسوند تشخیص نمی‌دهد. دستور `file` بخشی از محتوا را می‌خواند و می‌گوید فایل واقعاً متن، تصویر، آرشیو یا برنامه‌ی اجرایی است.",
        ],
        sample: { title: "بررسی پیش از اقدام", code: "ls -lah\nls -ld /tmp\nls -lt /var/log | head\nfile backup.dat /bin/ls" },
      },
      {
        id: "create",
        title: "ساختن: mkdir، rmdir و touch",
        paragraphs: [
          "`mkdir` دایرکتوری می‌سازد، اما اگر والد وجود نداشته باشد خطا می‌دهد. با `-p` همه‌ی والدهای لازم ساخته می‌شوند و وجود داشتن دایرکتوری هم خطا نیست.",
          "`rmdir` فقط دایرکتوری خالی را حذف می‌کند و به همین دلیل امن است. `rmdir -p a/b/c` به ترتیب `c`، `b` و `a` را، به شرط خالی بودن، حذف می‌کند.",
          "`touch` اگر فایل وجود نداشته باشد یک فایل خالی می‌سازد و اگر باشد زمان دسترسی و تغییر آن را به‌روز می‌کند؛ محتوا دست نمی‌خورد.",
        ],
        sample: { title: "ساختار پروژه", code: "mkdir -p project/src/utils project/docs\ntouch project/docs/README.md\ntouch -t 202401011200 old.txt\nrmdir project/src/utils" },
      },
      {
        id: "copy",
        title: "کپی: cp",
        paragraphs: [
          "`cp source target` یک نسخه‌ی مستقل می‌سازد. اگر مقصد دایرکتوری باشد، فایل با همان نام درون آن کپی می‌شود. اگر مقصد فایلی موجود باشد، بدون پرسش بازنویسی می‌شود مگر `-i` بدهید.",
          "برای دایرکتوری `-r` لازم است. دقت کنید `cp -r src dst` وقتی `dst` از قبل وجود دارد، `dst/src` می‌سازد؛ اما اگر وجود ندارد، خود `dst` نسخه‌ی `src` می‌شود. برای کپی «محتوای» دایرکتوری، شامل فایل‌های پنهان، از `cp -a src/. dst/` استفاده کنید.",
          "در کپی معمولی، نسخه‌ی جدید متعلق به کاربرِ کپی‌کننده است و زمان تازه می‌گیرد. `-p` مجوز، مالکیت (در حد اختیار شما) و زمان‌ها را حفظ می‌کند و `-a` علاوه بر آن، بازگشتی است و لینک‌های نمادین و ساختار درخت را همان‌طور نگه می‌دارد. برای پشتیبان‌گیری `-a` انتخاب درست است.",
        ],
        sample: { title: "انواع کپی", code: "cp app.conf app.conf.bak\ncp -i report.txt /tmp/\ncp -r src src-copy\ncp -a /var/www /backup/www" },
      },
      {
        id: "move-remove",
        title: "انتقال و حذف: mv و rm",
        paragraphs: [
          "`mv` هم جابه‌جا می‌کند و هم تغییر نام می‌دهد و برای دایرکتوری به `-r` نیاز ندارد. درون یک فایل‌سیستم فقط نام عوض می‌شود و inode همان می‌ماند، پس حتی برای فایل چند گیگابایتی آنی است.",
          "اگر مقصد روی فایل‌سیستم دیگری باشد، `mv` در واقع داده را کپی و سپس منبع را حذف می‌کند. این کار زمان‌بر است، به فضای کافی در مقصد نیاز دارد و inode عوض می‌شود.",
          "`rm` نام فایل را حذف می‌کند و بازگشتی در کار نیست. `-r` برای دایرکتوری و محتوایش، `-f` برای حذف بی‌پرسش و بی‌اعتنایی به فایل ناموجود و `-i` برای تأیید تک‌تک موارد است. اجازه‌ی حذف از مجوز دایرکتوریِ والد می‌آید، نه خود فایل.",
          "فایلی که نامش با `-` شروع می‌شود با گزینه اشتباه گرفته می‌شود؛ با `rm ./-name` یا `rm -- -name` آن را حذف کنید.",
        ],
        sample: { title: "با احتیاط", code: "mv draft.txt final.txt\nmv -i *.log logs/\nrm -i old.txt\nrm -r build/\nrm -- -strange-name" },
      },
      {
        id: "globbing",
        title: "الگوهای نام فایل (Globbing)",
        paragraphs: [
          "`*` هر تعداد نویسه (حتی صفر)، `?` دقیقاً یک نویسه و `[abc]` یکی از نویسه‌های داخل کروشه را تطبیق می‌دهد. `[a-z]` یک بازه است و `[!a-z]` یا `[^a-z]` یعنی هر نویسه‌ای بیرون از آن بازه.",
          "نکته‌ی اساسی: این Shell است که الگو را پیش از اجرای دستور به فهرست نام‌ها تبدیل می‌کند. `rm *.tmp` از دید `rm` همان `rm a.tmp b.tmp` است. اگر هیچ فایلی منطبق نباشد، Bash به‌طور پیش‌فرض خود الگو را دست‌نخورده می‌فرستد.",
          "`*` و `?` فایل‌های پنهان را نمی‌گیرند مگر الگو صریحاً با `.` شروع شود (یا گزینه‌ی `dotglob` فعال باشد). همچنین `/` با هیچ‌یک از این نویسه‌ها تطبیق نمی‌شود.",
          "اگر الگو باید به خود دستور برسد، مثلاً در `find -name`، آن را داخل کوتیشن بگذارید. بسط آکولاد مانند `file{1..3}` با Globbing فرق دارد: رشته تولید می‌کند، چه فایلی وجود داشته باشد چه نه.",
        ],
        sample: { title: "پیش‌نمایش الگو", code: "echo *.log\nls file?.txt\nls report-[0-9].csv\nls [!a-z]*\nls -d .*" },
      },
      {
        id: "find",
        title: "جستجو در درخت: find",
        paragraphs: [
          "شکل کلی `find [path...] [expression]` است: از مسیر داده‌شده همه‌ی زیرشاخه‌ها را پیمایش می‌کند و هر مورد را با شرط‌ها می‌سنجد. چند شرط پشت سر هم به معنای «و» است؛ `-o` یعنی «یا» و `!` نقیض می‌کند.",
          "`-name` بر اساس نام (حساس به حروف)، `-iname` بدون حساسیت، `-type f` فایل، `-type d` دایرکتوری و `-type l` لینک نمادین را انتخاب می‌کند.",
          "در `-size` علامت `+` یعنی بزرگ‌تر و `-` یعنی کوچک‌تر، با واحدهایی مانند `c` (بایت)، `k`، `M` و `G`. اندازه‌ها رو به بالا گرد می‌شوند؛ برای همین `-size -1M` فقط فایل‌های خالی را پیدا می‌کند.",
          "`-mtime` زمان تغییر محتوا را در بازه‌های ۲۴ ساعته می‌سنجد و کسر آن را دور می‌ریزد: `-mtime -7` یعنی کمتر از هفت روز پیش و `-mtime +7` یعنی دست‌کم هشت شبانه‌روز کامل.",
          "`-exec cmd {} \\;` دستور را برای هر مورد یک بار اجرا می‌کند و `-exec cmd {} +` نام‌ها را دسته‌ای می‌دهد که سریع‌تر است. پیش از `-exec rm` یا `-delete`، همان عبارت را بدون عمل اجرا کنید تا فهرست را ببینید.",
        ],
        sample: { title: "جستجوهای پرکاربرد", code: "find . -type f -name '*.conf'\nfind /var/log -type f -size +10M\nfind /tmp -type f -mtime +7\nfind . -name '*.tmp' -exec rm {} \\;" },
      },
      {
        id: "archive",
        title: "آرشیو در برابر فشرده‌سازی: tar",
        paragraphs: [
          "آرشیو کردن یعنی بستن چند فایل و دایرکتوری در یک فایل، همراه نام، مجوز و مالکیت. فشرده‌سازی یعنی کوچک کردن یک جریان داده. `tar` کار اول را می‌کند و با یک گزینه، فشرده‌ساز را هم فرا می‌خواند.",
          "عملیات اصلی `-c` (ساختن)، `-x` (باز کردن) و `-t` (فهرست کردن) است. `-z` برای `gzip`، `-j` برای `bzip2` و `-J` برای `xz` است و `-f` نام فایل آرشیو را می‌گیرد؛ پس در شکل با خط تیره باید آخرین حرف دسته باشد: `-czf` درست و `-cfz` غلط است.",
          "`-C` پیش از کار به دایرکتوری دیگری می‌رود: هنگام ساختن، مسیرهای داخل آرشیو کوتاه می‌شوند و هنگام باز کردن، فایل‌ها در آن مقصد (که باید از قبل وجود داشته باشد) قرار می‌گیرند. GNU `tar` نیز `/` ابتدای مسیرها را حذف می‌کند تا باز کردن آرشیو فایل‌های سیستم را بی‌خبر بازنویسی نکند.",
        ],
        sample: { title: "چرخه‌ی پشتیبان‌گیری", code: "tar -czf site.tar.gz -C /var/www html\ntar -tzf site.tar.gz\nmkdir -p /tmp/restore\ntar -xzf site.tar.gz -C /tmp/restore" },
      },
      {
        id: "compression",
        title: "فشرده‌سازها: gzip، bzip2 و xz",
        paragraphs: [
          "`gzip`، `bzip2` و `xz` هر کدام یک فایل را فشرده می‌کنند و به‌طور پیش‌فرض فایل اصلی را با نسخه‌ی `.gz`، `.bz2` یا `.xz` جایگزین می‌کنند. با `-k` اصل فایل می‌ماند.",
          "به‌طور معمول `gzip` سریع‌ترین است، `bzip2` فشرده‌تر و کندتر، و `xz` کوچک‌ترین خروجی را با مصرف زمان و حافظه‌ی بیشتر می‌دهد. نتیجه‌ی دقیق به نوع داده بستگی دارد.",
          "این ابزارها دایرکتوری را به یک فایل تبدیل نمی‌کنند؛ برای آن اول باید `tar` بزنید. باز کردن با `gunzip`، `bunzip2` و `unxz` (یا همان دستور با `-d`) انجام می‌شود.",
        ],
        sample: { title: "فشرده و باز کردن", code: "gzip -k access.log\ngzip -l access.log.gz\nbzip2 -9 dump.sql\nxz -d dump.tar.xz\ngunzip access.log.gz" },
      },
      {
        id: "cpio-dd",
        title: "کپی سطح پایین: cpio و dd",
        paragraphs: [
          "`cpio` برخلاف `tar` فهرست نام‌ها را از ورودی استاندارد می‌گیرد، برای همین معمولاً پشت `find` یا `ls` می‌آید. سه حالت دارد: `-o` ساختن آرشیو، `-i` بیرون کشیدن و `-p` کپی مستقیم درخت به مقصد. قالب initramfs لینوکس هم cpio است.",
          "`dd` داده را بلوک‌به‌بلوک از `if=` می‌خواند و در `of=` می‌نویسد؛ `bs=` اندازه‌ی بلوک و `count=` تعداد بلوک‌هاست. برای ساختن فایل با اندازه‌ی مشخص، تصویر گرفتن از دیسک و نوشتن ISO روی فلش کاربرد دارد.",
          "`dd` چیزی نمی‌پرسد. جابه‌جا نوشتن `if` و `of` یا اشتباه گرفتن نام دیسک داده را نابود می‌کند؛ پیش از اجرا با `lsblk` دستگاه را دقیق شناسایی کنید.",
        ],
        sample: { title: "cpio و dd", code: "find . -depth -print | cpio -ov > ../project.cpio\ncpio -idv < ../project.cpio\ndd if=/dev/zero of=blank.img bs=1M count=100\nsudo dd if=/dev/sda of=mbr.bin bs=512 count=1" },
      },
    ],
    commands: [
      {
        command: "ls",
        syntax: "ls [-laAdhRtSri] [file...]",
        summary: "محتوای دایرکتوری یا مشخصات فایل‌ها را فهرست می‌کند.",
        flags: [
          { flag: "-l", desc: "قالب بلند با مجوز، مالک، اندازه و زمان." },
          { flag: "-a", desc: "فایل‌های پنهان، شامل `.` و `..`؛ `-A` همان است بدون این دو." },
          { flag: "-d", desc: "خود دایرکتوری را نشان می‌دهد، نه محتوایش را." },
          { flag: "-h", desc: "همراه `-l`، اندازه‌ی خوانا." },
          { flag: "-R", desc: "زیرشاخه‌ها را هم فهرست می‌کند." },
          { flag: "-t / -S / -r", desc: "مرتب‌سازی بر اساس زمان، اندازه و وارونه کردن ترتیب." },
          { flag: "-i", desc: "شماره‌ی inode." },
        ],
        example: { code: "ls -lahtr /var/log\nls -ldi ." },
      },
      {
        command: "mkdir / rmdir",
        syntax: "mkdir [-pv] [-m mode] dir...  |  rmdir [-p] dir...",
        summary: "دایرکتوری می‌سازد و دایرکتوری خالی را حذف می‌کند.",
        flags: [
          { flag: "mkdir -p", desc: "والدهای لازم را می‌سازد و برای دایرکتوری موجود خطا نمی‌دهد." },
          { flag: "mkdir -m", desc: "مجوز دایرکتوری جدید را هنگام ساخت تعیین می‌کند." },
          { flag: "rmdir -p", desc: "دایرکتوری و والدهای خالی‌شده را پشت سر هم حذف می‌کند." },
        ],
        example: { code: "mkdir -m 700 private\nmkdir -p a/b/c && rmdir -p a/b/c" },
      },
      {
        command: "touch",
        syntax: "touch [-amc] [-t stamp] [-r ref] file...",
        summary: "فایل خالی می‌سازد یا زمان‌های فایل را به‌روز می‌کند.",
        flags: [
          { flag: "-a / -m", desc: "فقط زمان دسترسی یا فقط زمان تغییر محتوا." },
          { flag: "-c", desc: "اگر فایل وجود ندارد، آن را نمی‌سازد." },
          { flag: "-t STAMP", desc: "زمان دلخواه با قالب `[[CC]YY]MMDDhhmm`." },
          { flag: "-r FILE", desc: "زمان را از فایل دیگری برمی‌دارد." },
        ],
        example: { code: "touch notes.txt\ntouch -r original.txt copy.txt" },
      },
      {
        command: "cp",
        syntax: "cp [options] source... target",
        summary: "فایل و دایرکتوری کپی می‌کند.",
        flags: [
          { flag: "-r / -R", desc: "کپی بازگشتی دایرکتوری." },
          { flag: "-a", desc: "حالت آرشیو: بازگشتی با حفظ مجوز، مالکیت، زمان و لینک‌ها." },
          { flag: "-p", desc: "مجوز، مالکیت و زمان‌ها را حفظ می‌کند." },
          { flag: "-i", desc: "پیش از بازنویسی می‌پرسد." },
          { flag: "-u", desc: "فقط وقتی منبع تازه‌تر است یا مقصد وجود ندارد کپی می‌کند." },
          { flag: "-v", desc: "هر کپی را گزارش می‌دهد." },
        ],
        example: { code: "cp -av project /backup/\ncp -u *.conf /backup/etc/" },
      },
      {
        command: "mv",
        syntax: "mv [-finuv] source... target",
        summary: "فایل و دایرکتوری را جابه‌جا یا تغییر نام می‌دهد.",
        flags: [
          { flag: "-i", desc: "پیش از بازنویسی مقصد می‌پرسد." },
          { flag: "-n", desc: "فایل موجود را بازنویسی نمی‌کند." },
          { flag: "-f", desc: "بدون پرسش بازنویسی می‌کند." },
          { flag: "-v", desc: "هر انتقال را گزارش می‌دهد." },
        ],
        example: { code: "mv -n report.txt archive/\nmv old-name new-name" },
      },
      {
        command: "rm",
        syntax: "rm [-rfiIdv] file...",
        summary: "فایل و دایرکتوری را برای همیشه حذف می‌کند.",
        flags: [
          { flag: "-r", desc: "دایرکتوری و همه‌ی محتوایش." },
          { flag: "-f", desc: "بدون پرسش؛ فایل ناموجود خطا نیست." },
          { flag: "-i", desc: "برای هر مورد تأیید می‌گیرد." },
          { flag: "-I", desc: "فقط یک بار، پیش از حذف بازگشتی یا بیش از سه فایل می‌پرسد." },
          { flag: "-d", desc: "دایرکتوری خالی را حذف می‌کند." },
        ],
        example: { code: "rm -I *.tmp\nrm -rf ./build" },
      },
      {
        command: "find",
        syntax: "find [path...] [tests] [actions]",
        summary: "درخت دایرکتوری را بر اساس نام، نوع، اندازه، زمان و ویژگی‌های دیگر جستجو می‌کند.",
        flags: [
          { flag: "-name / -iname", desc: "تطبیق نام با الگوی کوتیشن‌شده، حساس یا غیرحساس به حروف." },
          { flag: "-type f|d|l", desc: "فایل معمولی، دایرکتوری یا لینک نمادین." },
          { flag: "-size +N", desc: "بزرگ‌تر از `N`، با پسوند `c`، `k`، `M` یا `G`." },
          { flag: "-mtime N", desc: "سن محتوا بر حسب روز؛ `+N` بیشتر و `-N` کمتر." },
          { flag: "-maxdepth N", desc: "عمق جستجو را محدود می‌کند." },
          { flag: "-exec cmd {} \\;", desc: "برای هر نتیجه دستور را اجرا می‌کند؛ با `+` دسته‌ای." },
          { flag: "-delete", desc: "نتایج را حذف می‌کند؛ حتماً آخرین بخش عبارت باشد." },
        ],
        example: { code: "find /home -iname '*.jpg' -size +5M\nfind . -type f -mtime -1 -exec ls -l {} +" },
      },
      {
        command: "tar",
        syntax: "tar (-c|-x|-t) [-v] [-z|-j|-J] -f archive [-C dir] [file...]",
        summary: "آرشیو می‌سازد، فهرست می‌کند و باز می‌کند.",
        flags: [
          { flag: "-c", desc: "ساخت آرشیو." },
          { flag: "-x", desc: "باز کردن آرشیو." },
          { flag: "-t", desc: "فهرست محتوا بدون باز کردن." },
          { flag: "-v", desc: "نمایش نام فایل‌ها هنگام کار." },
          { flag: "-f FILE", desc: "فایل آرشیو." },
          { flag: "-z / -j / -J", desc: "به ترتیب `gzip`، `bzip2` و `xz`." },
          { flag: "-C DIR", desc: "پیش از عملیات به `DIR` می‌رود." },
        ],
        example: { code: "tar -cJvf logs.tar.xz /var/log/nginx\ntar -xjf data.tar.bz2 -C /srv/data" },
      },
      {
        command: "gzip / bzip2 / xz",
        syntax: "gzip [-dkl1-9] file...  |  bzip2 [-dk1-9] file...  |  xz [-dkl0-9] file...",
        summary: "فایل‌ها را فشرده یا باز می‌کنند؛ `gunzip`، `bunzip2` و `unxz` معادل `-d` هستند.",
        flags: [
          { flag: "-d", desc: "باز کردن فایل فشرده." },
          { flag: "-k", desc: "فایل ورودی را نگه می‌دارد." },
          { flag: "-c", desc: "نتیجه را روی خروجی استاندارد می‌نویسد." },
          { flag: "-1 ... -9", desc: "سطح فشرده‌سازی: سریع‌تر تا کوچک‌تر." },
        ],
        example: { code: "xz -k -9 disk.img\ngzip -c notes.txt > notes.txt.gz" },
      },
      {
        command: "cpio",
        syntax: "cpio -o|-i|-p [-dmv] [directory]",
        summary: "با فهرست نام‌ها از `stdin` آرشیو می‌سازد، باز می‌کند یا درخت را کپی می‌کند.",
        flags: [
          { flag: "-o", desc: "حالت copy-out: ساخت آرشیو روی `stdout`." },
          { flag: "-i", desc: "حالت copy-in: بیرون کشیدن از آرشیوی که از `stdin` می‌آید." },
          { flag: "-p", desc: "حالت pass-through: کپی مستقیم به دایرکتوری مقصد." },
          { flag: "-d", desc: "دایرکتوری‌های لازم را می‌سازد." },
          { flag: "-m", desc: "زمان تغییر فایل‌ها را حفظ می‌کند." },
          { flag: "-t", desc: "فهرست محتوای آرشیو." },
        ],
        example: { code: "find /etc -name '*.conf' | cpio -o > conf.cpio\ncpio -itv < conf.cpio" },
      },
      {
        command: "dd",
        syntax: "dd if=input of=output [bs=N] [count=N] [skip=N] [seek=N]",
        summary: "داده را بلوک‌به‌بلوک کپی و تبدیل می‌کند.",
        flags: [
          { flag: "if=", desc: "ورودی؛ پیش‌فرض `stdin`." },
          { flag: "of=", desc: "خروجی؛ پیش‌فرض `stdout`." },
          { flag: "bs=", desc: "اندازه‌ی هر بلوک، مانند `512` یا `4M`." },
          { flag: "count=", desc: "تعداد بلوک‌هایی که کپی می‌شود." },
          { flag: "skip= / seek=", desc: "رد کردن بلوک‌ها در ورودی یا خروجی." },
          { flag: "status=progress", desc: "پیشرفت کار را نشان می‌دهد." },
        ],
        example: { code: "sudo dd if=debian.iso of=/dev/sdX bs=4M status=progress conv=fsync" },
      },
      {
        command: "file",
        syntax: "file [-iLz] name...",
        summary: "نوع واقعی فایل را از محتوای آن تشخیص می‌دهد.",
        flags: [
          { flag: "-i", desc: "نوع MIME." },
          { flag: "-L", desc: "لینک نمادین را دنبال می‌کند." },
          { flag: "-z", desc: "داخل فایل فشرده را هم بررسی می‌کند." },
        ],
        example: { code: "file /etc/passwd /bin/bash\nfile -i photo" },
      },
    ],
    configFiles: [
      { path: "/etc/skel", desc: "فایل‌های اولیه‌ای که هنگام ساخت کاربر جدید در خانه‌ی او کپی می‌شوند." },
      { path: "/tmp", desc: "فایل‌های موقت؛ با sticky bit هر کاربر فقط فایل‌های خودش را حذف می‌کند (مگر مالک دایرکتوری یا `root`)." },
      { path: "/var/log", desc: "لاگ‌ها و نسخه‌های فشرده‌ی چرخانده‌شده؛ هدف رایج `find` و `tar`." },
      { path: "/dev/zero", desc: "منبع بی‌پایان بایت صفر؛ ورودی معمول `dd` برای ساخت فایل خالی." },
      { path: "/dev/urandom", desc: "منبع داده‌ی تصادفی." },
      { path: "/dev/null", desc: "مقصدی که همه‌چیز را دور می‌ریزد." },
    ],
    examTips: [
      "`-z`، `-j` و `-J` در `tar` به ترتیب `gzip`، `bzip2` و `xz` هستند.",
      "GNU `tar` هنگام خواندن فایل، نوع فشرده‌سازی را خودش تشخیص می‌دهد؛ `tar -xf a.tar.xz` کافی است.",
      "`cp -a` برای حفظ همه‌ی ویژگی‌ها؛ `cp -r` فقط بازگشتی است.",
      "`find` الگو را خودش تطبیق می‌دهد؛ آن را کوتیشن کنید.",
      "`mkdir -p` والدها را می‌سازد و `rmdir` فقط دایرکتوری خالی را حذف می‌کند.",
      "`cpio` نام فایل‌ها را از `stdin` می‌گیرد، نه از آرگومان.",
      "در `dd` عملوندها خط تیره ندارند: `if=`، `of=`، `bs=`، `count=`.",
    ],
    pitfalls: [
      "`rm` سطل زباله ندارد؛ فاصله‌ی اضافه در `rm -rf dir /*` یعنی حذف از ریشه.",
      "نوشتن `find . -name *.log` بدون کوتیشن: اگر Shell الگو را بسط دهد، نتیجه غلط یا دستور خطادار می‌شود.",
      "نوشتن `tar -cfz`: حرف `z` نام آرشیو فرض می‌شود.",
      "فراموش کردن اینکه `gzip` فایل اصلی را حذف می‌کند.",
      "انتظار اینکه `*` فایل‌های پنهان را هم کپی یا حذف کند.",
      "جابه‌جا دادن `if=` و `of=` در `dd` و بازنویسی دیسک سالم.",
    ],
  },
  lab: {
    briefing: "فضای کاری `~/workspace` به‌هم‌ریخته است: فایل‌های تازه در `inbox`، کد در `src` و دایرکتوری خالی `backup` برای پشتیبان. آن را مرتب کنید. شبیه‌ساز زیرمجموعه‌ای از گزینه‌ها را دارد (مثلاً `find` فقط `-name` و `-type`)، الگوهای `[...]` و `{...}` را بسط نمی‌دهد و `gzip`، `cpio`، `dd` و `file` را اجرا نمی‌کند؛ آن‌ها را روی یک لینوکس واقعی تمرین کنید.",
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
      [`${workspace}/inbox/app.conf`]: appConf,
      [`${workspace}/inbox/server.log`]: serverLog,
      [`${workspace}/inbox/debug.log`]: debugLog,
      [`${workspace}/inbox/notes.txt`]: "call ops team\n",
      [`${workspace}/inbox/.env`]: "APP_ENV=lab\n",
      [`${workspace}/src/main.py`]: mainPy,
      [`${workspace}/src/README.md`]: "# demo\n",
      [`${workspace}/src/utils/helpers.py`]: helpersPy,
      [`${workspace}/src/utils/cache.pyc`]: "compiled\n",
      [`${workspace}/src/legacy.py/notes.md`]: "old module, moved\n",
      [`${workspace}/backup`]: { directory: true },
    },
    missions: [
      {
        id: "103.3-m1",
        title: "پروژه را مرتب کنید",
        prompt: "در `~/workspace` دایرکتوری‌های `project/config` و `project/logs` را بسازید. `inbox/app.conf` را در `project/config` کپی کنید (اصل آن بماند) و همه‌ی فایل‌های `.log` را از `inbox` به `project/logs` منتقل کنید.",
        hint: "`mkdir -p` والدها را می‌سازد؛ برای کپی `cp` و برای انتقال `mv` با الگوی `*.log` به کار می‌آید.",
        xpReward: 40,
        sampleSolution: "mkdir -p workspace/project/config workspace/project/logs && cp workspace/inbox/app.conf workspace/project/config && mv workspace/inbox/*.log workspace/project/logs",
        validate: ({ state: { vfs } }) =>
          vfs.readFile(`${workspace}/project/config/app.conf`) === appConf &&
          vfs.readFile(`${workspace}/inbox/app.conf`) === appConf &&
          vfs.readFile(`${workspace}/project/logs/server.log`) === serverLog &&
          vfs.readFile(`${workspace}/project/logs/debug.log`) === debugLog &&
          !vfs.exists(`${workspace}/inbox/server.log`) &&
          !vfs.exists(`${workspace}/inbox/debug.log`),
      },
      {
        id: "103.3-m2",
        title: "فایل‌های پایتون را فهرست کنید",
        prompt: "با `find` مسیر همه‌ی فایل‌های معمولی با پسوند `.py` زیر `workspace/src` را (نه دایرکتوری‌ها) پیدا و فهرست را در `workspace/py-files.txt` ذخیره کنید.",
        hint: "`-type f` و `-name` را با هم به کار ببرید، الگو را کوتیشن کنید و خروجی را با `>` بنویسید.",
        xpReward: 40,
        sampleSolution: "find workspace/src -type f -name '*.py' > workspace/py-files.txt",
        validate: (attempt) => {
          const list = attempt.state.vfs.readFile(`${workspace}/py-files.txt`);
          if (list === null || succeeded(attempt, "find").length === 0) return false;
          const paths = outputLines(list);
          return (
            paths.length === 2 &&
            paths.some((path) => path.endsWith("/main.py")) &&
            paths.some((path) => path.endsWith("/utils/helpers.py"))
          );
        },
      },
      {
        id: "103.3-m3",
        title: "پشتیبان بگیرید و بازیابی کنید",
        prompt: "از دایرکتوری `workspace/src` (همراه خود دایرکتوری `src`) آرشیو فشرده‌ی `workspace/backup/src.tar.gz` بسازید، سپس آن را داخل `workspace/restore` باز کنید.",
        hint: "`tar -czf` با `-C workspace` مسیرها را کوتاه می‌کند. پیش از باز کردن، مقصد را با `mkdir` بسازید و از `-xzf` و `-C` استفاده کنید.",
        xpReward: 40,
        sampleSolution: "tar -czf workspace/backup/src.tar.gz -C workspace src && mkdir -p workspace/restore && tar -xzf workspace/backup/src.tar.gz -C workspace/restore",
        validate: (attempt) =>
          succeeded(attempt, "tar").some((command) => tarFlags(command.argv.slice(1)).includes("x")) &&
          attempt.state.history.some(createsGzipArchive) &&
          attempt.state.vfs.exists(`${workspace}/backup/src.tar.gz`) &&
          attempt.state.vfs.readFile(`${workspace}/restore/src/main.py`) === mainPy &&
          attempt.state.vfs.readFile(`${workspace}/restore/src/utils/helpers.py`) === helpersPy,
      },
    ],
  },
  flashcards: [
    { id: "103.3-fc-1", tag: "cp", front: "برای کپی دایرکتوری با حفظ مجوزها، مالکیت، زمان‌ها و لینک‌ها چه می‌زنید؟", back: "حالت آرشیو `cp`.", commandExample: "cp -a /var/www /backup/www" },
    { id: "103.3-fc-2", tag: "Globbing", front: "چه کسی `*.txt` را بسط می‌دهد، دستور یا Shell؟", back: "Shell، پیش از اجرای دستور. فایل‌های پنهان را هم به‌طور پیش‌فرض نمی‌گیرد.", commandExample: "echo *.txt" },
    { id: "103.3-fc-3", tag: "find", front: "چطور فایل‌های بزرگ‌تر از ۱۰۰ مگابایت را پیدا می‌کنید؟", back: "با `-size +100M` و محدود کردن نوع به فایل.", commandExample: "find / -type f -size +100M" },
    { id: "103.3-fc-4", tag: "find", front: "`-mtime -2` چه فایل‌هایی را انتخاب می‌کند؟", back: "فایل‌هایی که محتوایشان کمتر از دو شبانه‌روز پیش تغییر کرده است.", commandExample: "find . -type f -mtime -2" },
    { id: "103.3-fc-5", tag: "tar", front: "گزینه‌های فشرده‌سازی `tar` برای `gzip`، `bzip2` و `xz` کدام‌اند؟", back: "به ترتیب `-z`، `-j` و `-J`.", commandExample: "tar -cJf a.tar.xz dir/" },
    { id: "103.3-fc-6", tag: "tar", front: "چطور محتوای آرشیو را بدون باز کردن می‌بینید؟", back: "با عملیات `-t`.", commandExample: "tar -tvf backup.tar.gz" },
    { id: "103.3-fc-7", tag: "فشرده‌سازی", front: "چطور فایل را با `gzip` فشرده کنیم و اصل آن بماند؟", back: "با گزینه‌ی `-k`.", commandExample: "gzip -k access.log" },
    { id: "103.3-fc-8", tag: "cpio", front: "`cpio` فهرست فایل‌ها را از کجا می‌گیرد؟", back: "از ورودی استاندارد؛ معمولاً از `find`.", commandExample: "find . | cpio -o > ../a.cpio" },
    { id: "103.3-fc-9", tag: "dd", front: "چطور فایلی ۵۰ مگابایتی پر از صفر می‌سازید؟", back: "خواندن از `/dev/zero` با بلوک یک مگابایتی و ۵۰ بلوک.", commandExample: "dd if=/dev/zero of=test.img bs=1M count=50" },
    { id: "103.3-fc-10", tag: "file", front: "چطور نوع واقعی فایلی بدون پسوند را تشخیص می‌دهید؟", back: "با `file` که محتوای آن را بررسی می‌کند.", commandExample: "file mystery" },
  ],
  interviewQuestions: [
    {
      id: "103.3-iv-1",
      type: "interview",
      difficulty: "مقدماتی",
      question: "فایلی به نام `-rf` در دایرکتوری ساخته شده است. چطور فقط همان فایل را حذف می‌کنید؟",
      answer: [
        "نوشتن `rm -rf` نام را گزینه تعبیر می‌کند و فایل حذف نمی‌شود.",
        "مسیر نسبی بدهید: `rm ./-rf`، تا آرگومان با `-` شروع نشود.",
        "یا با `--` پایان گزینه‌ها را اعلام کنید: `rm -- -rf`.",
        "با `ls` نتیجه را بررسی کنید و مراقب باشید `*` در همان دایرکتوری می‌تواند چنین نامی را به صورت گزینه به دستور بدهد.",
      ],
      keyTakeaway: "`--` به دستور می‌گوید هر چه بعدش آمده نام است، نه گزینه.",
    },
    {
      id: "103.3-iv-2",
      type: "interview",
      difficulty: "متوسط",
      question: "چرا جابه‌جایی یک فایل ۲۰ گیگابایتی گاهی آنی است و گاهی چند دقیقه طول می‌کشد؟",
      answer: [
        "اگر منبع و مقصد روی یک فایل‌سیستم باشند، `mv` فقط ورودی دایرکتوری را تغییر می‌دهد و داده جابه‌جا نمی‌شود.",
        "اگر فایل‌سیستم‌ها متفاوت باشند، داده کپی و سپس منبع حذف می‌شود.",
        "با `df source target` می‌توان فهمید هر مسیر روی کدام فایل‌سیستم است.",
        "در حالت دوم فضای مقصد را پیش از شروع بررسی کنید و برای داده‌ی مهم ابتدا کپی، سپس checksum و در آخر حذف کنید.",
      ],
      keyTakeaway: "تغییر نام درون فایل‌سیستم ارزان است؛ عبور از فایل‌سیستم یعنی کپی واقعی.",
    },
    {
      id: "103.3-iv-3",
      type: "scenario",
      difficulty: "متوسط",
      question: "دستور `find . -name *.log` در بعضی دایرکتوری‌ها درست کار می‌کند و در بعضی خطای `paths must precede expression` می‌دهد. چرا؟",
      answer: [
        "الگو بدون کوتیشن است، پس Shell پیش از `find` آن را بسط می‌دهد.",
        "اگر هیچ فایل منطبقی در دایرکتوری جاری نباشد، الگو دست‌نخورده می‌رسد و دستور به ظاهر درست است.",
        "اگر یک فایل منطبق باشد، فقط همان نام جستجو می‌شود؛ اگر چند فایل باشند، نام‌های اضافی مسیر تعبیر شده و خطا می‌دهند.",
        "راه درست `find . -name '*.log'` است؛ پیش از هر `-exec rm` یا `-delete` هم فهرست را ببینید.",
      ],
      keyTakeaway: "الگوی `find` را همیشه کوتیشن کنید.",
    },
    {
      id: "103.3-iv-4",
      type: "scenario",
      difficulty: "پیشرفته",
      question: "دیسک پر شده، لاگ ۳۰ گیگابایتی را با `rm` حذف کرده‌اید ولی `df` هنوز همان فضای اشغال‌شده را نشان می‌دهد. چه می‌کنید؟",
      answer: [
        "`rm` فقط نام را برمی‌دارد؛ تا وقتی پردازشی فایل را باز نگه داشته، inode و داده آزاد نمی‌شوند.",
        "با `lsof +L1` فایل‌های حذف‌شده‌ای را که هنوز باز هستند و پردازش مربوط را پیدا کنید.",
        "سرویس را reload یا restart کنید تا فایل بسته شود؛ اگر ممکن نیست، از طریق `/proc/PID/fd/N` محتوای آن را خالی کنید.",
        "برای تکرار نشدن، `logrotate` را تنظیم کنید و لاگ فعال را به جای حذف، با `truncate -s 0` خالی کنید.",
      ],
      keyTakeaway: "فضا وقتی آزاد می‌شود که آخرین نام حذف و آخرین دسترسی باز بسته شده باشد.",
    },
  ],
  goldenSummary: {
    keyCommands: [
      { cmd: "mkdir -p a/b/c", desc: "ساخت مسیر تودرتو" },
      { cmd: "cp -a src dst", desc: "کپی با حفظ ویژگی‌ها" },
      { cmd: "mv old new", desc: "انتقال یا تغییر نام" },
      { cmd: "rm -r dir", desc: "حذف بازگشتی" },
      { cmd: "find . -type f -name '*.log'", desc: "جستجو بر اساس نوع و نام" },
      { cmd: "tar -czf a.tar.gz dir", desc: "آرشیو و فشرده‌سازی" },
      { cmd: "tar -xzf a.tar.gz -C dest", desc: "بازیابی در مقصد" },
      { cmd: "find . | cpio -o > a.cpio", desc: "آرشیو با cpio" },
      { cmd: "dd if=in of=out bs=4M", desc: "کپی بلوکی" },
      { cmd: "file name", desc: "تشخیص نوع فایل" },
    ],
    examTraps: [
      "`*` فایل‌های پنهان را شامل نمی‌شود.",
      "`-f` در `tar` باید بلافاصله پیش از نام آرشیو باشد.",
      "`gzip` بدون `-k` فایل اصلی را برمی‌دارد.",
      "`-mtime +7` از هشت شبانه‌روز کامل شروع می‌شود.",
    ],
    quickRecap: [
      "دایرکتوری نام‌ها را به inodeها وصل می‌کند.",
      "Shell الگوها را پیش از دستور بسط می‌دهد.",
      "`cp -a` برای پشتیبان و `-r` برای کپی ساده‌ی درخت است.",
      "`tar` آرشیو می‌کند و `gzip`، `bzip2` و `xz` فشرده.",
      "پیش از حذف، فهرست را ببینید.",
    ],
  },
};
