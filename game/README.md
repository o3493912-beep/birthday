# عالمي الصغير · My Little World

## اللعب

افتحي رابط اللعبة في متصفّح يدعم الرسوم الثلاثية الأبعاد. ستحتاجين إلى الإنترنت للتحقّق من كلمة السر عند فتح اللعبة، حتى عند استخدام ملف **My Little World.html**. اختاري «تذكّرني على هذا الجهاز» على جهازكِ الخاص فقط. يمكنكِ قفل اللعبة ونسيان كلمة السر من الإعدادات دون حذف تقدّمكِ.

- اسحبي عصا التحكّم للمشي أو الركض، أو المسِي وجهتك مباشرة. اسحبي المشهد للدوران وباعدي بين إصبعين للتقريب.
- افتحي صندوق البريد الأحمر. نظّفي الأحواض وازرعي البذور واسقيها. بيعي المحصول من الحقيبة أو استخدمي الفراولة في المطبخ.
- زوري البيت لأخذ المكوّنات من الثلاجة. اسحبي المكوّنات إلى الوعاء أو المسِيها. حضّري البان كيك أو اخبزي كيكة وزيّنيها.
- اختاري «التزيين» لترتيب البيت وتغيير ألوانه أو توسيع حديقتك. اسحبي الأثاث إلى مساحة فارغة ثم اختاري «تدوير».
- افتحي المقهى من الخريطة مقابل 45 Coins ومحلّ الحلويات مقابل 65 Coins. بعد جلوس الضيف، المسِي طلبه لتتوجّهي إلى آلة القهوة أو الفرن. اسحبي المكوّن إلى الكوب أو المسِيه. ضعي الطلب على الصينية والمسِي زر «توصيل» بجانب اسم الضيف للتوصيل واستلام المبلغ. استلمي مكافآت الإنجازات من صورة سما.
- من صورة سما، افتحي الخزانة لتجربة تسريحات وملابس جديدة. زوري دار الأزياء أو مرسم الأقمشة من الخريطة. يمكنكِ إعادة ارتداء أي قطعة اشتريتِها مجانًا.
- اختاري قطعة في معرض الأثاث لشرائها للبيت بعد المعاينة وتأكيد الشراء. لتأثيث غرفة الهوايات، افتحي قائمة التزيين من داخله. المسِي أي قطعة في وضع الترتيب لطلائها أو بيعها بنصف السعر.
- اقطفي أزهار البستان كل يوم، ثم زوري مشغل الهدايا لتحويلها إلى أعمال يدوية وبيعها.
- من الحقيبة اختاري «تناول» أو خذي طبقكِ من الموقد إلى المائدة ثم أكّدي الأكل. لبيع الطعام يلزم تأكيد منفصل. إذا جاعت سما كثيرًا، ستتجه إلى المطبخ بنفسها عندما تكون القوائم مغلقة.
- تشير ⚡ إلى الطاقة و🍴 إلى الشبع. نامي على السرير عندما تكونين جاهزة. عند 11 مساءً تنام سما تلقائيًا وتستيقظ عند 8 صباحًا. ينتظركِ بريد جديد كل صباح.
- افتحي «المهام» ثم «المكافآت» لجمع العملات والبلورات. تُضاف المكافآت اليومية غير المستلمة عند النوم.
- تحكّمي بالموسيقى والمؤثرات من الإعدادات. يُحفظ تقدّمك محليًا في المتصفّح، مع نسخة احتياطية. استخدمي المتصفّح نفسه والعنوان نفسه للمتابعة. حذف بيانات الموقع أو نقل ملف اللعبة قد يفقدكِ الوصول إلى الحفظ.

## Publish to GitHub Pages

1. Clone the existing repository `https://github.com/o3493912-beep/birthday` in GitHub Desktop. Use the main branch.
2. Extract `birthday-upload.zip` into the repository root beside the original `index.html`. Merge the two folders and replace matching files. Keep the original root `index.html`. Check for `.github/workflows/deploy.yml`, `game/src/access.ts` and `game/tests/access.spec.mjs`. Do not extract into the existing `game` folder.
3. When ready to publish, choose **Settings → Pages → Build and deployment → Source → GitHub Actions** on GitHub. Commit the additions to main and use **Push origin** in GitHub Desktop.
4. Check **Actions → Deploy My Little World to Pages**. You can also use **Run workflow** on main.
5. After deployment, open `https://o3493912-beep.github.io/birthday/`. Tap the game to start audio.

Future pushes to main rebuild the site. The workflow tests the password screen and validation before uploading the build. It deploys the contents of `game/dist/` as the site root, leaving the original repository files in place. Run local development commands from the folder containing the game's package.json. Run `npm run build` and then `npm run preview` to test the URL ending in `/birthday/`.

The workflow prefers `game/` and recognizes the older nested `game/game/` layout and standalone root layout. It prints the selected path in the Actions log. The build, tests and artifact all use that directory. After building both editions, run `npm test -- --config=./playwright.config.mjs --workers=1 'access\.spec\.mjs$'` to repeat the authentication check in PowerShell or Bash.

After deployment, check the live URL in a fresh private browser window. The password screen must appear before the player or game canvas. If the game opens immediately, verify that the latest workflow succeeded and that Pages is using GitHub Actions. An earlier deployment can stay online until a replacement succeeds.

Progress is stored in the browser on each device. Local, single-file and hosted copies do not share saves.

## Password compatibility

Use the same HTTPS origin and browser profile as the previous site for automatic entry. Its storage helper saved the logical key `pw` as a JSON string under `sk_pw`. The game reads that entry first and keeps it in place. New remembered passwords use the literal `pw` key. Locking clears both entries and preserves game progress.

Both builds require a connection to Google Apps Script at startup. The browser fetches the encrypted rows and validates the password locally. It never submits passwords or game data to the script. Each startup requires successful decryption of at least one valid record. A missing or empty dataset, unexpected response, timeout or connection failure keeps the game locked. A temporary service failure preserves saved credentials for another attempt on reload. Invalid saved passwords are cleared after unsuccessful validation against encrypted rows. Remembered passwords are readable by scripts on the same origin. This client-side screen does not restrict access to the public game files.

The browser tests intercept the endpoint with synthetic encrypted rows. They do not use real passwords or retrieve the old site's content.

## Development

Use Node.js 22.12+ and npm. Run in this directory.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5191/ on the computer. Use HTTPS for phone testing because Web Crypto requires a secure context. Saves use the existing key my-little-world:1 and its :backup suffix. Older version 1 saves are upgraded on load.

```sh
npm run build
npm run portable
npm test
```

The build produces dist/ for static hosting. The portable script embeds the assets in My Little World.html. Playwright tests require installed Microsoft Edge and use port 5192. Tests use isolated profiles. The mobile journey grants test coins for shop coverage. Its animation frame measurements are desktop emulation results. Test on physical phones before release.

Desktop controls include arrows or WASD, Shift to run, F to interact, I for inventory, R to rotate furniture, dragging to orbit and scrolling to zoom.

Three.js, Tajawal and license notices are bundled. The original instrumental soundtrack was generated with Sound and crossfaded into a 62-second loop. Short interaction sounds are synthesized with Web Audio.
### Business coverage

Run `node src/vendorSmoke.mjs` for a separate Edge test that advances the visitor clock, checks routes, prepares all nine drinks including the rose latte, serves all 11 desserts from stocked inventory and checks upgrade purchases and ratings. The full Playwright journeys use normal walking, customer timing and cooking. The pastry test supplies starting cash and a carrot to cover all five new baking recipes offline.

The daily clock runs from 08:00 to 23:00 in ten minutes of foreground play at normal frame rates. Sleep completes the day. Letters rotate after the introductory gift. Local save versions 1 and 2 are read in place. The new meters, crystals and mail state default automatically. The former graphics and clock preferences are fixed to high and running.

The house and annex each have their own furniture layout and share the wall and floor palette. Each catalog entry can be placed once per room. The two businesses each have two tables and one active preparation station. A packed order survives reload. An unfinished baking session returns its ingredients to the player by only consuming stock at the final step.
