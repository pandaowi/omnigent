# Handoff pekerjaan fork Omnigent / IPLabs

Diperbarui **26 November 2026, Asia/Jakarta**. Ini snapshot kerja dan batas otorisasi terakhir, bukan laporan pemeriksaan server secara langsung pada tanggal tersebut. Dokumentasi ini dibuat dari source, Git lokal, catatan QA dan operasi pada 24–25 November. Pembuatan awal dokumen ini tidak menjalankan deployment atau tes aplikasi baru; follow-up pengembangan dan QA setelahnya dicatat pada changelog bagian 19.

**Pembaruan publikasi lokal:** user kemudian meminta commit dokumentasi dan perubahan yang sudah selesai, dengan production tetap ditunda. Commit follow-up `c6d95d8a81` memakai judul `fix: finalize agent assistance and document fork handoff`; gunakan `git log -1` dan `git status --short` untuk memastikan hasil dan hash aktual. Cakupannya perubahan assignment user, recovery/rendering mention beserta tes dan dokumentasi. `pnpm-lock.yaml` serta `paseo.json` sengaja dikecualikan. Ini bukan otorisasi push atau deployment.

## 1. Baca terlebih dahulu

1. [AGENTS.md](../AGENTS.md): aturan repository, matriks server dan deployment, desain, QA, serta hook.
2. [CUSTOM_FEATURES.md](CUSTOM_FEATURES.md): inventaris lengkap fitur kustom dan titik integrasi upstream.
3. [VERSION_CHANGELOG.md](VERSION_CHANGELOG.md): riwayat, perbandingan versi, dan hasil QA per perubahan.
4. [ARCHITECTURE_AND_SETUP.md](ARCHITECTURE_AND_SETUP.md): arsitektur/infrastruktur; bagian lama dan roadmap perlu dibaca bersama status terbaru ini.

`docs/MEMORY.md` menjelaskan fitur memory produk upstream, bukan handoff project. Jangan menimpanya dengan catatan sesi ini.

## 2. Status Git dan pengiriman

| Item | Snapshot terakhir |
| --- | --- |
| Baseline upstream lokal | `v0.23.0`, commit `033963227a3b54803ae00c5ef0f0f6fe97f5549d` |
| Branch kerja | `upgrade/v0.23.0-with-custom-features` |
| Identitas rilis fork di dokumentasi | `v0.23.0-iplabs.1` |
| Commit sebelum follow-up | `97795e2b6b` — division-aware agents, chat mentions, themed administration dan hardening |
| Remote-tracking branch lokal | `737cb2e192`; ini bukan hasil fetch baru pada 26 November |
| Push terakhir | Ditolak hook `reference-policy`; commit lokal belum berhasil dipush |
| Perubahan setelah commit tersebut | Assignment user, recovery refinements dan UI mention terbaru dicakup commit follow-up di atas; periksa log dan sisa working tree aktual |
| Development | File server/UI disinkronkan; Runner development dipatch secara incremental dan dimuat ulang saat idle pada 25 November |
| Production | **Ditunda atas pilihan eksplisit user.** Tidak menerima rilis ini |

Perintah aman untuk mengawali pekerjaan lanjutan:

```bash
git branch --show-current
git log -3 --oneline
git status --short
git diff --stat
git diff --name-only
```

Jangan reset atau clean working tree. `pnpm-lock.yaml` memiliki diff yang sengaja tidak dimasukkan ke commit tersebut; perubahan UI bukan otorisasi mengganti seluruh resolusi dependensi. CLI pnpm lokal yang dipakai sebelumnya berbeda major dengan `packageManager` manifest. Gunakan versi manifest dan audit frozen lockfile sebelum rilis berikutnya; jangan membuang diff lokal tanpa memahami asalnya.

`paseo.json` dan file baru yang muncul setelah sesi pengembangan juga harus dipertahankan. Jangan otomatis memasukkannya ke commit, menganggapnya hasil pekerjaan ini, atau mencetak isinya tanpa kebutuhan.

**Follow-up setelah commit tersebut:** perbaikan menu Members supervisor dan mention agent pada chat baru dicatat pada changelog bagian 19. UI sudah disinkronkan ke development dengan backup; health 200 dan hash script cocok dengan build lokal. Sebanyak 134 tes terfokus, typecheck, lint dan build lulus. Perubahan ini terpisah dari commit di atas; periksa diff untuk status commit aktual.

**Pemisahan administrasi berikutnya (bagian 20):** resource divisi dan jumlah anggota ada di Divisions/My Division; pengelolaan pengguna, membership/role dan akses individual dipusatkan di Members. Tautan dari detail divisi memakai filter URL. Hak membership tetap admin-only mengikuti backend sebelumnya. Source server dan UI development telah disinkronkan dengan backup; health 200, build/script cocok, 26 tes UI serta 6 tes API/RBAC lulus dan pemeriksaan tipe bersih. Runner tidak dipatch.

## 3. Production tertunda dan blocker push

User memilih **“Tunda production; pertahankan fix di development dahulu.”** Permintaan deployment sebelumnya sudah digantikan oleh keputusan tersebut. Lanjutkan production hanya jika user kembali memintanya; tidak perlu menciptakan approval tambahan setelah ada instruksi baru yang jelas.

Pada percobaan push 25 November, hook commit lulus, tetapi hook push memeriksa keseluruhan branch terhadap default branch remote dan menemukan **365 referensi lama pada 102 file**. Temuan mencakup kode/dokumentasi integrasi lama di luar perubahan UI terbaru. Ini bukan sekadar kegagalan satu file baru.

Jangan memakai `--no-verify`, menambah suppression/exemption, mengubah hook, atau mengubah default branch untuk melewati pemeriksaan. Pembersihan luas belum diotorisasi: user memilih menunda production, bukan memperluas scope untuk membersihkan seluruh branch.

Sebelum proses tertahan, backup database, data aplikasi, konfigurasi deployment dan image production dibuat. Repository production diarahkan ke fork dengan remote upstream terpisah. Branch/image aplikasi production belum diganti; pemeriksaan terakhir saat itu menunjukkan server lama `0.21.0` tetap sehat. Verifikasi ulang keadaan nyata sebelum operasi mendatang; jangan menganggap source `v0.23.0-iplabs.1` sudah berjalan di production.

Log sementara penolakan push tersedia ketika sesi ini berjalan pada `/tmp/omnigent-release-push.log`. File `/tmp` bisa hilang dan bukan satu-satunya sumber dokumentasi; ulangi pemeriksaan yang relevan ketika rilis dilanjutkan.

## 4. Ringkasan pekerjaan yang sudah dilakukan

| Kelompok pekerjaan | Hasil / acuan |
| --- | --- |
| Agent identity dan squad safety | Avatar/display name, detail agent, klik kartu anggota; partial edit menjaga resource dan secret; squad membawa bundle lengkap — changelog 7 |
| Assignment divisi | Admin menyiapkan agent/team, anggota divisi dapat memakai dengan konfigurasi read-only — bagian 8 |
| Members dan execution settings | Tema, Select, alignment Access, status Runner dan form akses — bagian 9 |
| Runners | Directory dan assignment management mengikuti desain administrasi — bagian 10 |
| Divisions / navigation | Tampilan dirapikan dan menu divisi duplikat dihilangkan — bagian 11; Members supervisor dikembalikan dengan scope divisi pada bagian 19 |
| Mention dalam chat berjalan | Popup individual agents, child dispatch, completion inbox dan retry safety — bagian 12 |
| Grouping Members | Admin melihat semua dengan grup; supervisor hanya divisi kelolaan; role per membership; total akun unik — bagian 13 |
| Release hardening / ikon | Aksen tema di administrasi dan Agents & Teams; UUID aman di HTTP; gate fixes — bagian 14 |
| Assignment user dan kolaborasi | Assign users terpisah dari divisi; cleanup WebSocket; nama completion; koordinasi parent — bagian 15 |
| Mention berulang | Unique dispatch title; recovery Runner parent sebelum create; judul internal tidak bocor — bagian 16 |
| Tampilan bantuan agent | Deduplikasi salinan, sumber katalog, mention pill, task card dan empty-inbox guidance — bagian 17 |

Semua status “sudah” di atas menunjuk implementasi di source/development, bukan publikasi production. Ikon tema, source code, konfigurasi database dan model yang dipilih user adalah hal berbeda.

Squad contoh Land of Dawn — App Development memakai Yu Zhong, Kagura, Johnson, Lolita dan Sun. Preferensi user: seluruh agent application development memakai `gpt-6.1-terra`. Assignment App Dev dan perubahan avatar/model dilakukan pada data development; Git deploy tidak otomatis menyalin data itu ke production.

## 5. Batas perilaku yang perlu dijelaskan ke user

- Hak pakai agent dari assignment user atau divisi tidak membuka konfigurasi dan tidak melewati izin Runner/model/workspace.
- Share chat tidak otomatis memublikasikan semua agent di dalamnya ke popup penerima. Assignment agent tetap diperlukan untuk managed agents.
- Team tidak muncul sebagai pilihan mention. Native UI harness wrappers juga dikeluarkan dari popup individual agents.
- Salinan agent identik hanya dideduplikasi pada katalog mention. Record database tidak dihapus.
- Pemilihan agent di popup belum menjalankan tugas; dispatch terjadi ketika pesan dikirim.
- Retry pengiriman memakai child dan stable event ID yang sama. Pengiriman yang ambigu tidak diulang otomatis menjadi child baru.
- Framework mengarahkan parent untuk acknowledge lalu mengakhiri giliran, menunggu completion notice, dan merangkum setelah hasil diambil. Belum ada jaminan scheduler Multica yang memaksa semua anggota squad bekerja pada setiap permintaan.
- Perbaikan rendering berlaku juga pada pesan lama yang mempunyai bentuk marker/hint yang dikenal. Warning dan tool-call lama tetap merupakan riwayat; jangan menghapusnya untuk membuat tampilan seolah tidak pernah gagal.

## 6. Catatan sinkronisasi development

Alamat, user SSH, port, project Compose dan container gunakan matriks [AGENTS.md](../AGENTS.md). Development menggunakan build + sinkronisasi file; production direncanakan melalui Git, tetapi saat ini masih ditunda.

Server, Web UI dan instalasi Runner adalah target terpisah. Menyalin UI saja tidak memperbaiki tracking/inbox Runner. Sebaliknya, mengubah source lokal tidak otomatis mengubah file yang diimpor proses di server atau Runner.

Instalasi Runner development lebih tua daripada source lokal dan melaporkan versi handshake lama meskipun beberapa file sudah dipatch. **Jangan menimpa seluruh installed `runner/app.py` dengan file lokal.** Pekerjaan sebelumnya menggunakan hash/context checks, backup, patch bagian yang diperlukan, compile/import check, lalu restart lewat supervisor yang sudah diverifikasi. Pertahankan pola ini sampai ada upgrade Runner penuh yang direncanakan dan diverifikasi.

Pada satu sinkronisasi, backend sempat gagal start karena `organization_store.py` memerlukan fallback catalog baru tetapi modul dependensinya belum ikut disalin. Dependensi kemudian dilengkapi dan health kembali 200. Untuk pekerjaan berikutnya, susun closure dependensi sebelum restart, termasuk schema/API/module yang saling mengimpor. Catatan ini penting agar tidak mengulangi deployment parsial.

Backup yang dibuat pada sesi ini berada pada host/container/Runner terkait. Beberapa arsip server berada di `/tmp`, sehingga tidak layak dianggap backup permanen. Verifikasi keberadaan, tanggal dan target backup sebelum rollback; jangan pernah menghapus volume database untuk memperbaiki masalah UI.

## 7. Verifikasi yang benar-benar dilakukan

Angka berikut adalah hasil run terpisah pada 25 November, **bukan total yang boleh dijumlahkan** dan bukan tes ulang 26 November.

| Cakupan | Hasil tercatat |
| --- | --- |
| Rilis awal backend | 216 passed; regresi fallback/reset password 6 passed |
| Rilis awal frontend | 197 passed |
| Assignment user, WebSocket, recovery, prompt, RBAC | 164 backend passed; 52 frontend passed |
| Repeated mention dan Runner recovery | 8 backend passed; 9 dispatch frontend passed |
| Rendering mention, progress card, parser dan katalog terbaru | 109 frontend passed |
| Recovery, prompt dan agent API terbaru | 131 backend passed |
| Pemeriksaan tipe dan lint terfokus terakhir | Frontend/backend typecheck lulus; Ruff/Oxlint lulus |
| UI build terakhir | Lulus, 3.46 detik |
| Pemeriksaan setelah sync terakhir | Health development 200; Runner reconnect; tiga copy agent identik terpetakan ke satu identitas katalog |

Tidak ada browser verification proaktif atau task model baru yang dijalankan untuk validasi perubahan UI terakhir. Source/API/component tests tidak membuktikan seluruh perilaku model nyata. Periksa izin browser pada instruksi task saat ini sebelum memakai browser; jangan menyimpulkan screenshot user merupakan izin otomatis menjalankan browser.

Untuk perubahan berikutnya pilih tes terkecil yang relevan, bukan otomatis menjalankan semua perintah berikut:

```bash
.venv/bin/pytest tests/server/test_supervisor_rbac_and_workspace.py
.venv/bin/pytest tests/server/routes/test_agent_install.py
.venv/bin/pytest tests/server/routes/test_session_updates_ws.py
.venv/bin/pytest tests/runner/test_subagent_recovery.py tests/server/test_agent_mentions.py tests/runtime/test_prompt.py
cd web
pnpm exec vitest run src/lib/agentMentions.test.ts src/lib/composerMentions.test.ts src/components/chat/AgentAssistanceSummary.test.tsx
pnpm exec tsc -b
pnpm build
```

Gunakan pnpm dari manifest dan environment Python yang sesuai repository. Build dibutuhkan untuk artefak UI yang disinkronkan; jangan menjadikan semua checks ini prasyarat setiap styling tweak.

### Verifikasi langsung squad setelah perbaikan administrasi

Pada 26 November dilakukan uji nyata Land of Dawn dari akun `appdev`, yang terkonfirmasi sebagai **Supervisor App Dev, bukan Global Admin**. Ini adalah akun yang sesi loginnya disediakan user untuk pengujian. Jangan menyebutnya pengujian akun dengan role Member biasa.

- Squad dipilih dari New Chat, lalu lead diminta secara eksplisit mendelegasikan tugas diagnostik terpisah kepada Kagura, Johnson, Lolita dan Sun.
- Kelima agent hanya diminta memeriksa direktori kerja/pengguna sistem; setiap child menghasilkan marker uniknya. Tidak diminta menulis file aplikasi, membaca credential, mengubah izin atau melakukan deployment.
- UI menampilkan empat child nyata berstatus Done, completion notice dan dua pembacaan inbox pada lead, lalu rangkuman akhir dengan empat marker dan `ALL_FOUR_RETURNED`.
- Seluruh hasil melaporkan user sistem `coder` dan workspace App Dev milik akun tersebut; lead juga memeriksa konteks shellnya sendiri.
- Lead melaporkan kesalahan pemanggilan batch awal `TypeError: tools.exec_command is not a function`, kemudian pulih dengan pemanggilan langsung. Catat sebagai kesalahan tool invocation yang pulih, bukan kegagalan akhir atau bukti bahwa tidak pernah ada error.
- Hasil ini membuktikan jalur delegasi eksplisit dan pengembalian hasil untuk squad yang diuji. Ini belum membuktikan scheduler otomatis untuk semua permintaan, seluruh role akun, pekerjaan development kompleks, atau semua kombinasi model/harness.

Production tetap ditunda. Tidak ada perubahan source, konfigurasi akses, deployment, commit atau push dalam sesi uji langsung ini. Catatan QA pada bagian sebelumnya tetap historis; run baru ini melengkapi, bukan mengulang seluruh suite tersebut.

### Follow-up kompatibilitas tool Codex SDK

Perbaikan berikutnya berada pada `inner/codex_executor.py` dan komposer framework `runtime/prompt.py`. App-server dengan bridge tool dimulai dengan kedua gate `features.code_mode=false` dan `features.code_mode_host=false`; gate startup tidak cukup ditaruh di `thread/start`. Model diberi arahan framework khusus harness Codex SDK untuk memakai `exec_command` dan `sys_session_send` sebagai pemanggilan langsung. Instruksi ini dikomposisi setelah teks pengguna, tidak ditambahkan ke AgentSpec portabel atau diduplikasi pada adapter. Native Codex dan harness lain tidak menerima arahan ini.

Tes adapter terfokus lulus 25 skenario dan 2 subtests; komposisi prompt lulus 36 skenario; Pyrefly nol error dan Ruff lulus. Patch dipasang dengan hash/context check, backup dan compile/import check pada server development serta instalasi Runner development yang lebih lama, lalu dimuat ulang setelah sesi idle. Jangan menimpa seluruh modul Runner lama dengan versi source lokal.

Run percobaan dicatat dengan jujur: flag per-thread tidak efektif; flag startup legacy saja masih gagal pada giliran lanjutan; kedua flag tanpa arahan prompt masih menghasilkan percobaan Code Mode yang ditolak dan kemudian pulih. Run final setelah arahan prompt (`LOD-20261126-05`) menyelesaikan empat child dan lead tanpa intervensi; kelimanya idle, empat marker native terverifikasi dan hasil kembali sebagai `ALL_FOUR_RETURNED`. Lima rollout tidak memiliki pemanggilan Code Mode atau error helper. Tidak ada child duplikat. Lead masih menunggu melalui empat sleep dan dua pemeriksaan child sebelum membaca inbox terakhir, sehingga efisiensi penantian tetap pekerjaan terpisah. Akun uji tetap Supervisor non-admin, bukan role Member biasa.

Container Runner development berada pada host fisik yang sama dengan production. Reload pada container development bukan deployment aplikasi production; aplikasi production tetap ditunda. Follow-up ini belum dicommit atau dipush.

### Follow-up layout chat ringkas

Tipografi transcript, label tool dan status agent diperkecil secara proporsional pada tema yang ada. Notice sub-agent rata kiri, bingkai/jarak lebih ringan dan panel mention responsif lebih padat. Ini perubahan styling; log Started/Completed serta tool trace belum digabung/dideduplikasi. Build UI lulus 4.04 detik dan artefak disinkronkan ke development dengan backup. Tidak menjalankan browser, tes atau typecheck tambahan; production tetap ditunda. Untuk QA manusia, refresh chat yang memiliki beberapa child dan periksa label panjang, status serta detail yang dibuka pada mobile/desktop.

### Follow-up Read inbox

Tool Read inbox sekarang memakai tab Results yang memisahkan completion per tugas dan merender Markdown dengan HTML literal. Raw tetap menyimpan data asli pada jalur tool yang sama. Parser mempertahankan format tak dikenal dan membedakan gagal/dibatalkan/tanpa output; tidak mengubah protokol backend atau lifecycle. Tes terfokus 18 passed, typecheck/lint lulus dan build 4.51 detik; UI development disinkronkan dengan backup. Run awal ToolCard memiliki 5 kegagalan di luar inbox terkait ekspektasi styling/tema, dicatat pada changelog bagian 24. Production tetap ditunda. Uji manusia: refresh chat lama, buka Read inbox → Results untuk memeriksa tabel/daftar dan hasil per tugas, lalu Raw untuk memeriksa payload semula.

### Follow-up lima tes ToolCard

Lima kegagalan ToolCard pada run inbox sudah ditangani. Label aksi/path dan angka diff memiliki pemisah whitespace nyata; ekspektasi skala teks/warna disesuaikan dengan desain yang berlaku. Tes terminal memakai provider tema eksplisit dan mencakup kedua skema app, pin terminal serta kembali ke auto. Seluruh tiga file terkait lulus **95 tes**, tanpa skip; build 4.30 detik. Typecheck dan lint terfokus lulus; UI disinkronkan ke development dengan backup/restart saat idle. Catatan kegagalan pada bagian inbox tetap historis; lihat changelog bagian 25 untuk status terbaru. Production tetap ditunda.

### Diagnosis foto pada AGY production

Inspeksi baca-saja mengonfirmasi Runner production sesi yang dilaporkan masih memakai matcher paste per baris. Header/path attachment yang membungkus tampak di input, namun gagal verifikasi draft dan submit dibatalkan. Source lokal sudah memiliki matching lintas baris; tes regresi foto baru dan skenario terkait lulus 13 tes. Bridge AGY pada instalasi Runner development juga belum memiliki helper terbaru tersebut. Jangan menyatakan fix AGY sudah tersinkron hanya karena Codex atau UI sudah disinkron. Tidak mengubah server/sesi atau melakukan deployment untuk diagnosis ini; production tetap ditunda. Pengiriman bridge dan uji upload/model nyata masih terpisah dari hasil unit test ini.

## 8. Langkah uji manusia dan pekerjaan berikutnya

1. Hard refresh development; di popup mention, pastikan copy identik muncul satu kali, team/wrapper tidak ikut, dan konteks sumber/harness/model terlihat.
2. Kirim mention dari chat utama. Pesan harus menjadi pill + task card, tanpa marker session ID dan instruksi runtime yang terlihat di bubble, copy atau edit.
3. Lihat status aktual, klik kartu untuk membuka child, dan pastikan hasil kembali ke parent. Ulangi agent yang sama: jangan ada 409; retry gagal kirim jangan menghasilkan tugas ganda.
4. Periksa trace apakah parent mengakhiri giliran saat menunggu dan tidak polling inbox terus-menerus. Ini masih perlu evaluasi model nyata setelah perbaikan terakhir.
5. Uji assignment dengan akun admin dan penerima: granted user dapat memilih/mention agent; user tanpa grant tidak dapat; konfigurasi tetap read-only; revocation berlaku tanpa menghapus grant divisi lain.
6. Bandingkan directory admin dan supervisor; tutup/buka grup Members dan periksa total akun unik serta metadata divisi.

Jalur model nyata untuk delegasi squad eksplisit sudah diuji seperti catatan di atas. Prioritas lanjutan adalah evaluasi mention/handoff setelah reconnect, cakupan akun Member biasa, dan perencanaan upgrade Runner yang konsisten. Scheduler otomatis setara Multica, publikasi Git, serta production rollout adalah pekerjaan terpisah yang belum selesai/diotorisasi ulang.

Jangan melanjutkan aplikasi maritim atau landing page yang kebetulan terlihat dalam chat pengujian tanpa permintaan user. Itu konteks tugas pengguna di dalam produk, bukan scope pengembangan platform ini.
