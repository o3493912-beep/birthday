# عالمي الصغير · My Little World

## اللعب

افتحي **My Little World.html** في متصفّح يدعم الرسوم الثلاثية الأبعاد. الموسيقى والخطوط مضمّنة في الملف. يبدأ الصوت بعد أول لمسة. إذا فتح الهاتف الملف في عارض مستندات، استخدمي رابط اللعبة من خادم محلي.

- اسحبي عصا التحكّم للمشي أو الركض، أو المسِي وجهتك مباشرة. اسحبي المشهد للدوران وباعدي بين إصبعين للتقريب.
- افتحي صندوق البريد الأحمر. نظّفي الأحواض وازرعي البذور واسقيها. بيعي المحصول من الحقيبة أو استخدمي الفراولة في المطبخ.
- زوري البيت لأخذ المكوّنات من الثلاجة. اسحبي المكوّنات إلى الوعاء أو المسِيها. حضّري البان كيك أو اخبزي كيكة وزيّنيها.
- اختاري «التزيين» لترتيب البيت وتغيير ألوانه أو توسيع حديقتك. اسحبي الأثاث إلى مساحة فارغة ثم اختاري «تدوير».
- افتحي المقهى من الخريطة مقابل 45 Coins ومحلّ الحلويات مقابل 65 Coins. بعد جلوس الضيف، المسِي طلبه لتتوجّهي إلى آلة القهوة أو الفرن. اسحبي المكوّن إلى الكوب أو المسِيه. ضعي الطلب على الصينية والمسِي رقم الطاولة للتوصيل واستلام المبلغ. استلمي مكافآت الإنجازات من صورة سما.
- من صورة سما، افتحي الخزانة لتجربة تسريحات وملابس جديدة. زوري دار الأزياء أو مرسم الأقمشة من الخريطة. يمكنكِ إعادة ارتداء أي قطعة اشتريتِها مجانًا.
- اختاري قطعة في معرض الأثاث لشرائها للبيت. لتأثيث الجناح الجديد، افتحي قائمة التزيين من داخله. المسِي أي قطعة في وضع الترتيب لطلائها أو بيعها بنصف السعر.
- اقطفي أزهار البستان كل يوم، ثم زوري مشغل الهدايا لتحويلها إلى أعمال يدوية وبيعها.
- تحكّمي بالموسيقى والمؤثرات والجودة من الإعدادات. يُحفظ تقدّمك محليًا في المتصفّح، مع نسخة احتياطية. استخدمي المتصفّح نفسه والعنوان نفسه للمتابعة. حذف بيانات الموقع أو نقل ملف اللعبة قد يفقدكِ الوصول إلى الحفظ.

## Publish to GitHub Pages

1. Clone the existing repository `https://github.com/o3493912-beep/birthday` in GitHub Desktop. Use the main branch.
2. Extract `birthday-upload.zip`. Copy both `.github` and `game` into the clone beside the original `index.html`. Keep the original file. Verify that GitHub Desktop lists `.github/workflows/deploy.yml` and `game/index.html` with no deletions.
3. When ready to publish, choose **Settings → Pages → Build and deployment → Source → GitHub Actions** on GitHub. Commit the additions to main and use **Push origin** in GitHub Desktop.
4. Check **Actions → Deploy My Little World to Pages**. You can also use **Run workflow** on main.
5. After deployment, open `https://o3493912-beep.github.io/birthday/`. Tap the game to start audio.

Future pushes to main rebuild the site. The workflow deploys the contents of `game/dist/` as the site root, leaving the original repository files in place. Run local development commands from the folder containing the game's package.json. Run `npm run build` and then `npm run preview` to test the URL ending in `/birthday/`.

Progress is stored in the browser on each device. Local, offline and hosted copies do not share saves.

## Development

Use Node.js 22.12+ and npm. Run in this directory.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5191/ on the computer. For a phone on the same trusted Wi-Fi, run `npm run dev -- --host 0.0.0.0` and open the Network URL printed by Vite. The offline file and each server origin store separate saves. Saves use the existing key my-little-world:1 and its :backup suffix. Older version 1 saves are upgraded on load.

```sh
npm run build
npm run portable
npm test
```

The build produces dist/ for static hosting. The portable script embeds the assets in My Little World.html. Playwright tests require installed Microsoft Edge and use port 5192. Tests use isolated profiles. The mobile journey grants test coins for shop coverage. Its animation frame measurements are desktop emulation results. Test on physical phones before release.

Desktop controls include arrows or WASD, Shift to run, F to interact, I for inventory, R to rotate furniture, dragging to orbit and scrolling to zoom.

Three.js, Tajawal and license notices are bundled. The original instrumental soundtrack was generated with Sound and crossfaded into a 62-second loop. Short interaction sounds are synthesized with Web Audio.
### Business coverage

Run `node src/vendorSmoke.mjs` for a separate Edge test that advances the visitor clock, checks routes, prepares every drink, serves all 11 desserts from stocked inventory and checks upgrade purchases and ratings. The full Playwright journeys use normal walking, customer timing and cooking. The pastry test supplies starting cash and a carrot to cover all five new baking recipes offline.

The house and annex each have their own furniture layout and share the wall and floor palette. Each catalog entry can be placed once per room. The two businesses each have two tables and one active preparation station. A packed order survives reload. An unfinished baking session returns its ingredients to the player by only consuming stock at the final step.
