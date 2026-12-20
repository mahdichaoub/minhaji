# Source of the course «تعلَّم التجويد»

The files in this folder are copied **byte for byte** from the open course below. Nothing in them is edited here
(rule 4): a fix goes to the author, or waits for the review of a qualified tajwid teacher (`docs/decisions.md`).

| | |
|---|---|
| Course | «تعلَّم التجويد» (Learn Tajweed), by Mohamed Idris, https://dartajweed.com |
| Repository | github.com/edriso/learn-tajweed |
| Commit | `426b71f660f45e97661f436646b4a3b17549c7ae` (22 Aug 2026) |
| Licence | 0BSD (free to copy and change, no conditions), see `LICENSE` and `NOTICE` |
| Riwaya | Hafs from Asim, by the Shatibiyyah |

What was copied: the 34 lessons `src/content/lessons/*.md` (to `lessons/`), `src/lib/units.ts` (to `units.ts.txt`),
`src/lib/rules.ts` (to `rules.ts.txt`; renamed so they are not compiled), `LICENSE` and `NOTICE`.
`tools/import-tajwid.mjs` reads these files and writes `../data/course.json`; `node tools/import-tajwid.mjs --check`
fails when a file below no longer matches its sha256, or when `course.json` no longer matches what the tool builds.

The author asks (a request, not a condition) that points the scholars dispute stay written as disputed.

## sha256 of every vendored file

| File | sha256 |
|---|---|
| `LICENSE` | d809512b4949f62dddd3919f9ac67772533b460606780a4ef1ce650ff8f03c6b |
| `NOTICE` | 74c942ec9c9ae849626ac34c2a122a2730feb39eb2101304313e1fdff461da0d |
| `units.ts.txt` | 6a6c6bf2b4b6b4d0a57e8e5c57ef5fcb3107c6e6ef83f87ab342a3bac0802e77 |
| `rules.ts.txt` | a3897a456299573b7c25e71d0d57116be6661d7b3d9d3131185d397ce6212dfa |
| `lessons/ahkam-ar-ra.md` | 9f5b4c5beed98a70e2256764d9cf2e591e97c87e7829807cebc730f9f5a4ee09 |
| `lessons/al-akhta-ash-shai3ah.md` | 36da25c581c70ad08027b20036f65f4c84f4f9149acfc77cd5c4704d82d5d4e5 |
| `lessons/al-furooq.md` | 066db0c04aa7695c94a75b88dc42c58ce4e45404b9d92b532e17fa130ea5ff71 |
| `lessons/al-lahn.md` | 1332fd5202df710bd2a9069941166157203cd22947eb0caae5f34da411dfb805 |
| `lessons/alamat-al-waqf.md` | ec81d5781f14eeeeab8e4771e934d643264b9b1c735476066d61a4c9630c52be |
| `lessons/ghunnah.md` | 90e55d4ecf051b4329165570a9738dc09dd811c53daeb7efebd0a34017fce544 |
| `lessons/haa-ad-dameer.md` | dfe69b16eb46d8d17a192caf7f5fb0ce0a31f40234bbf0812fcd5a57bc028938 |
| `lessons/hamzat-al-wasl.md` | 550c25d9e017d179a53be420bb53d9387e93c8714db08573acefde1194966f82 |
| `lessons/idgham-nun.md` | 6ba3701dda7f3afdfe924f94155b4906b14df83181e85d8ed6d3dda1d67d87bd |
| `lessons/ikhfa-haqiqi.md` | b2f98d64d10626c7b2a11535dbc0137d60bd7d29afb6bc9d7a2a292256468622 |
| `lessons/iqlab.md` | 99d213549f20335c09c4806553a283d8feb73240b81d023021f91e95c202f152 |
| `lessons/istiaadha-basmala.md` | 7fde5acdae2aa093507336945c3011270f3f7a421a29c7358fd0117e098e1de8 |
| `lessons/izhar-halqi.md` | a6f81e6221adf90c7aee1a9983aa24ddd9aef5bc4a35793b0a0547c66db91f00 |
| `lessons/jam3-al-ahkam.md` | 84b224f246a2ea7a73455e90bf89822f01aab0c0e8c40b272969a3a8c0714de1 |
| `lessons/kayfiyyat-al-waqf.md` | 8dda9501baa2f6e8208772376ea9bc36ce05db2cbf4d41aba47a25947c19de1f |
| `lessons/khittat-al-murajaah.md` | 6cb573469c902ae0c7c55f0e869d2df92ea5f2245242eb6073587744516c4ccb |
| `lessons/lafz-al-jalalah.md` | fed06855a56af5c105f2c458d82a7ce656ba33d4223b671a2738628b2a78ef1c |
| `lessons/lam-shamsiyyah-qamariyyah.md` | 8feaf06be05e5028069b1ecde1aa751ab82c88b1058db25899c2fcc31614e54c |
| `lessons/madd-arid-leen.md` | 5b17621d65784ebf27379348f5875b94d2c76de5daf5f79968090df350e51472 |
| `lessons/madd-badal-iwad-silah.md` | 346c54fac8fa34ae28ad18574f1d1764773ef5b60d26bcd14a42df8e7fd21458 |
| `lessons/madd-lazim.md` | 54a8847c82edf8fc66677a2933ce5092d48461adb9fea92d8171f9a718672f0b |
| `lessons/madd-muttasil-munfasil.md` | 4d2ed1cc60f96b2d38c25571a5602f050261974f21b547467481f56949ef0066 |
| `lessons/madd-tabee3i.md` | b625df23c7d3bb35aaae6e64d57f2c1fe6a9585f1ac81be22b959ac451774527 |
| `lessons/makharij.md` | 014ca3fbb10942275edaa30d90d2f51e57af8e1411918634570641a903bb9f65 |
| `lessons/maratib-tilawah.md` | 9908f20cfbd6842114b21c32448b28c638eaf43425b2d27169b2a56a7fbb154b |
| `lessons/mawadi-khassah.md` | 66fbe71f03858ab6ef02bb3cef46bc148dca377ad7d9b6c8d99a7d15301398f3 |
| `lessons/meem-sakinah.md` | 9edf204861cbbac7f5d246ecf8b94384ce3137f1f5c956978ac2cebe80b2c5d5 |
| `lessons/mutamathilain.md` | 64d331a244af43746e00ed99bcda1c83c8fdb394ab8d656598bb486b7d03ad0b |
| `lessons/nun-sakinah-intro.md` | 8eac96e9f57ca438539c2a769970e0a4b0b09127b2068a2df19ac97fa505bb26 |
| `lessons/qalqalah.md` | fd60b759d8643a351c0e10c2917fd92067f49b52bd80ee92727db22fc247a545 |
| `lessons/sifat.md` | 4117a9db365da8567648aab69904f46c41b140a2d2c281d73eaea0e1ee130822 |
| `lessons/tafkheem-tarqeeq.md` | f32620818dd27ec62cde9755ffe50737c8b99c8f152cf31cf16ed085e55b1696 |
| `lessons/waqf-ibtida.md` | 125d5987f0cba6ba4519547264b085ff0eaed9d006a85212ddcba9146a64ff13 |
| `lessons/what-is-tajweed.md` | 468f677a8ac4dda76c2ad7cedbdc05afcc4c8a107c0115f261fb873137a21b2e |
