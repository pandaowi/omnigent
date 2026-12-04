# Inventaris fitur kustom IPLabs dan batas upstream

Snapshot dokumentasi: **26 November 2026, Asia/Jakarta**. Dokumen ini menjelaskan lapisan fork, bukan daftar fitur yang seluruhnya sudah dipublikasikan atau tersedia di production. Status pengiriman ada di [AGENT_HANDOFF.md](AGENT_HANDOFF.md); riwayat perubahan dan hasil QA ada di [VERSION_CHANGELOG.md](VERSION_CHANGELOG.md).

## 1. Baseline dan cara membedakan perubahan

Baseline pembanding lokal adalah tag upstream `v0.23.0`, commit `033963227a3b54803ae00c5ef0f0f6fe97f5549d`. Identitas rilis fork yang dipakai dalam dokumentasi adalah `v0.23.0-iplabs.1`; branch integrasinya `upgrade/v0.23.0-with-custom-features`. Nomor versi package, handshake Runner, commit Git, dan isi file yang sedang terpasang dapat berbeda karena development memakai sinkronisasi file.

Gunakan tiga kategori berikut ketika melakukan upgrade:

| Kategori | Cakupan | Perlakuan saat merge |
| --- | --- | --- |
| Fondasi upstream | Session/child session, event dan stream, inbox, native harness adapters, permission primitives, bundle/spec loader, store, workflow/task infrastructure | Pertahankan kontrak upstream; gunakan kembali helper yang sudah tersedia |
| Kustomisasi fork terdahulu | Branding IPLabs, integrasi Coder, tiga tingkat RBAC dan isolasi workspace, penyesuaian native harness/probing, team builder dan tampilan tugas | Audit diff terhadap tag upstream; jangan dianggap kode upstream hanya karena berada di file lama |
| Pengembangan sesi ini | Keamanan edit bundle, squad dari registered agents, assignment divisi/user, redesign administrasi, mention agent dalam chat berjalan, pemulihan dan tampilan delegasi | Pertahankan modul tambahan beserta integrasi kecil di file upstream dan tesnya |

Istilah “kustom” di sini menunjuk implementasi/perilaku fork yang harus dipertahankan. Ini tidak berarti upstream sama sekali tidak memiliki mekanisme serupa. Contohnya, mention kita menggunakan child session dan inbox upstream, bukan membangun execution engine baru.

Untuk melihat perubahan yang sudah di-commit dan yang masih lokal secara terpisah:

```bash
git diff --stat v0.23.0 HEAD
git diff --stat
git status --short
```

## 2. Inventaris perilaku produk

| Fitur kustom | Perilaku yang harus dipertahankan | Batas / status |
| --- | --- | --- |
| Branding dan tema IPLabs | Tema emas/gelap Omnigent, branding produk, ikon khusus; layout mengikuti charcoal-ui melalui token tema | Jangan menimpa tema dengan warna charcoal hardcoded |
| Registered agents | Display name dan avatar terpisah dari identifier; identifier dibuat otomatis; pemilihan Runner dan probing model | Ikon harness asli tetap memakai `ComposerAgentIcon`; avatar memakai komponen avatar aplikasi |
| Keamanan edit konfigurasi | Edit sebagian tidak membuang file instruksi, skills, MCP, resource, executable bits, atau secret yang tidak sedang diubah | Grant pemakaian agent bukan grant melihat/mengedit konfigurasi |
| Squad / Team | Pilih leader dari registered single agent dan additional members; salin bundle lengkap; anggota menjadi tools agent nyata | Team dan native UI wrappers tidak boleh menjadi anggota squad |
| Detail anggota squad | Avatar dan tautan kartu anggota menuju detail agent sumber untuk penyesuaian | Sumber agent dan snapshot dalam squad merupakan dua resource yang perlu diperhatikan saat edit |
| Enterprise RBAC | Global Admin, Supervisor, Member; batas divisi dan workspace tetap diperiksa di backend | Filter frontend bukan satu-satunya pengaman |
| Assignment divisi | Admin pemilik agent/squad memberi hak pakai ke anggota divisi terpilih | Tidak memindahkan ownership dan tidak membuka konfigurasi |
| Assignment user | Admin pemilik agent/squad memberi hak pakai langsung ke user tertentu tanpa membership divisi | Grant user dan divisi bersifat OR; keduanya bisa dicabut secara terpisah |
| Members | Directory terpusat, undangan, membership/role divisi dan akses eksekusi individual; grouping Global Admins lalu divisi dan subgrup role | Admin mengubah membership/role; supervisor tetap pada undangan dan akses dalam scope divisi tanpa memperluas izin backend |
| Execution settings | Form Runner/harness/model/default yang mengikuti tema, Select aplikasi, alignment dan footer yang rapi | Tetap tunduk pada izin divisi, Runner, model, dan workspace |
| Runners | Tabel administrasi, status online/offline, akses divisi/user dan pengaturan model | Gunakan istilah Runner dalam UI |
| Divisions / My Division | Ringkasan divisi, jumlah anggota, supervisor, Runner/model dan agent/team yang diassign; tautan Manage members membawa filter divisi ke Members | Form dan roster pengelolaan anggota dipusatkan di Members; alokasi resource divisi tetap di Divisions |
| Agents & Teams | Agents dan Teams dipisahkan; area server/assigned agents tersendiri | Assignment langsung ke user juga termasuk assigned agents |
| Aksen ikon | Emas untuk team/admin/supervisor, biru untuk divisi/Runner/access, hijau untuk member/agent sesuai konteks | Gunakan token tema; avatar karakter tidak diganti |
| Mention agent pada chat baru/berjalan | Pilih single agent dari popup `@`, kirim tugas, buat child session, hasil kembali ke parent inbox | Bukan pilihan team; teks `@nama` yang tidak dipilih sebagai tag bukan dispatch terstruktur |
| Tampilan delegasi | Mention pill dan kartu tugas dengan status child serta tautan ke panel agent | Metadata teknis tetap dikirim ke model, tetapi tidak ditampilkan sebagai isi pesan pengguna |
| Deduplikasi popup | Salinan dengan nama dan digest bundle identik ditampilkan satu kali, mengutamakan hasil katalog milik user | Tidak menghapus baris agent; bundle berbeda tetap menjadi pilihan berbeda |
| Recovery mention | Identitas dispatch unik, stable message ID untuk retry, pemulihan Runner parent sebelum create child | Pengiriman yang tidak pasti tidak boleh otomatis diulang menjadi child baru |
| Koordinasi parent | Acknowledge singkat, akhiri giliran, tunggu completion notice, ambil inbox lalu rangkum hasil | Instruksi model bukan jaminan deterministik bahwa model tidak akan pernah menyimpang |

## 3. Bundle agent dan squad

Lokasi utama:

- `omnigent/server/agent_config.py`: proyeksi konfigurasi tanpa membocorkan credential dan partial edit bundle.
- `omnigent/server/agent_squad.py`: komposisi leader/member dari bundle lengkap, bukan menyalin nama/role saja.
- `omnigent/server/routes/builtin_agents.py`: integrasi API agent, konfigurasi, squad, assignment dan katalog.
- `web/src/lib/agentBundle.ts`, `web/src/lib/agentIdentity.ts`: pembentukan bundle dan identitas UI.
- `web/src/pages/settings/CreateTeamPage.tsx`, `CreateAgentWizard.tsx`, `AgentDetailView.tsx`.
- `web/src/components/AgentAvatar.tsx`, `TeamCompositionCard.tsx`.

`config.yaml` menyimpan identitas tampilan dalam `params.display_name` dan `params.avatar`. `params.squad` menyimpan referensi leader, member IDs, dan generated member names. `tools.agents` serta direktori `agents/<name>/` berisi anggota yang benar-benar dapat dijalankan. Squad membawa snapshot bundle; jangan berasumsi perubahan pada sumber agent otomatis mengganti semua snapshot squad.

Root konfigurasi squad berasal dari leader. Karena itu Runner/model pada root squad berfungsi sebagai konfigurasi coordinator/lead, sedangkan setiap member membawa konfigurasi harness/model dari bundle masing-masing. Ini bukan pengaturan model global untuk seluruh chat user.

Konfigurasi contoh yang disiapkan dalam sesi ini adalah **Land of Dawn — App Development**: Yu Zhong sebagai lead/arsitek, Kagura frontend/UX, Johnson backend/data, Lolita QA/security, Sun DevOps. Preferensi user adalah **gpt-6.1-terra untuk seluruh agent application development**, bukan Sol. Squad dibagikan ke App Dev pada data development. Nama, avatar, grant, dan pilihan model ini merupakan data/config aplikasi, bukan alasan menambahkan hardcoded model/karakter ke engine atau menganggap data yang sama sudah ada di production.

## 4. Hak akses agent dan sharing chat

| Resource / izin | Memberikan | Tidak otomatis memberikan |
| --- | --- | --- |
| Share chat | Akses ke chat sesuai level grant | Publikasi semua agent yang terlibat ke katalog mention penerima |
| Assign divisions | Hak pakai agent bagi anggota divisi terpilih | Ownership, hak edit, credential atau bypass Runner/workspace |
| Assign users | Hak pakai langsung bagi user terpilih | Hak edit atau akses ke resource eksekusi yang belum diizinkan |
| Ownership agent | Kontrol bundle dan konfigurasi sesuai aturan aplikasi | Hak eksekusi di sembarang Runner |

Penyimpanan assignment ada pada `SqlAgentDivisionAccess` / tabel `agent_division_access` dan `SqlAgentUserAccess` / tabel `agent_user_access` di `organization_store.py`. Baris policy kosong tetap bermakna pencabutan eksplisit; jangan menggantinya dengan “tidak ada policy” yang bisa mengaktifkan fallback akses lama.

Endpoint resource divisi `GET /v1/agents/assigned-to-division/{division_id}` tersedia untuk global admin atau supervisor divisi tersebut. Hasil hanya berasal dari grant divisi, bukan grant langsung user atau keanggotaan di divisi lain. Endpoint tidak mengubah izin pakai atau edit agent.

API yang dipakai UI:

```text
GET /v1/agents/{agent_id}/divisions
PUT /v1/agents/{agent_id}/divisions   { division_ids: [...] }
GET /v1/agents/{agent_id}/users
PUT /v1/agents/{agent_id}/users       { user_ids: [...] }
```

`division_agent_access()` dan method store yang namanya masih menyebut division sekarang juga memperhitungkan grant user. Nama tersebut dipertahankan untuk kompatibilitas integrasi; jangan keliru membacanya sebagai cek divisi saja. Pemeriksaan ini dipakai oleh katalog/detail, validasi session creation, dan batas konfigurasi. `AgentDivisionAccess.tsx` menampilkan dua aksi assignment terpisah untuk menghindari penyimpanan dua grant yang setengah berhasil.

## 5. Alur mention dan progres

1. `useAgentMentions.ts` / `agentMentions.ts` membaca katalog milik user dan server/assigned agents dengan pagination. Deduplikasi ID tetap berlaku; deduplikasi salinan memakai nama + `bundle_digest`.
2. User memilih entry popup, lalu mengirim pesan. Pemilihan saja belum menjalankan agent. Pada chat baru, katalog juga tersedia sebelum session dibuat; initial input yang mengandung tag agent ditunda ke jalur send setelah parent memiliki ID server.
3. Untuk parent yang terikat host, backend memeriksa edit access dan menjalankan helper recovery Runner yang sudah ada sebelum menyimpan child.
4. Frontend membuat registered-agent child. Judul internal membawa stable dispatch ID agar dua tugas untuk agent yang sama tidak bertabrakan pada unique constraint parent/title.
5. Label `omnigent.agent_mention`, `omnigent.agent_mention_name`, dan avatar opsional menjaga identitas. Child diberi tugas dengan stable event ID.
6. Parent menerima reference child dan metadata dispatch. UI menggunakan parser mention yang sama untuk tampilan, copy dan edit agar marker/hint tidak bocor.
7. Runner mendaftarkan child ke mekanisme tracking/fan-out/inbox yang sudah ada. Hasil selesai memicu completion notice dan wake parent.
8. Parent mengambil hasil dan memberikan rangkuman. Saat child masih pending, empty inbox memberi arahan mengakhiri giliran dan menunggu notifikasi, bukan polling terus-menerus.

Lokasi tambahan khusus fitur ini:

- `omnigent/server/agent_mentions.py`: validasi individual-agent invitation.
- `web/src/lib/agentMentions.ts`: katalog, dispatch, cache retry dan stable IDs.
- `web/src/hooks/useAgentMentions.ts`: pilihan popup pada chat baru maupun berjalan.
- `web/src/shell/NewChatDialog.tsx`, `web/src/store/chatStore.ts`: create parent lalu resolve tag agent pada pengiriman pertama; partial dispatch memakai retry ID yang sama.
- `web/src/components/chat/AgentAssistanceSummary.tsx`: kartu progres menggunakan cache dan classifier status yang sudah ada.

Titik integrasi pada fondasi upstream:

- `routes/_sessions/orchestration.py`, `routes/sessions/routes_core.py`, `_sessions/helpers.py`: create, recovery, discovery, label/display dan cleanup socket.
- `runner/app.py`, `subagent_recovery.py`, `subagent_work.py`, `tool_dispatch.py`: snapshot identity, tracking, completion, inbox.
- `runtime/prompt.py`: canonical framework instructions; adapter hanya mengangkut hasil komposisi.
- `composerMentions.ts`, `FileMentionMenu.tsx`, `chatBubbleParts.tsx`: transport marker, pilihan dan rendering.

Jangan mengubah unique constraint untuk menyelesaikan benturan judul; jangan menghapus child lama agar retry terlihat berhasil; jangan menyembunyikan kegagalan aktual dengan status Working palsu.

Renderer inbox kustom berada di `InboxResultsBody.tsx` dan parser `inboxResults.ts`, dengan satu registrasi di `toolViews.ts`. Hasil wrapper lama ditampilkan per tugas memakai Markdown aman; Raw, fallback tidak dikenal dan error tetap tersedia. Ini lapisan presentasi frontend, tanpa mengubah protokol hasil/inbox upstream.

## 6. Administrasi dan lapisan kustom terdahulu

Perubahan presentasi utama berada di `MembersPage.tsx`, `RunnersManagementPage.tsx`, `DivisionsPage.tsx`, `settingsNav.tsx`, serta halaman settings agent. Navigation membedakan administrasi global dan cakupan supervisor. Role dan Division tetap dalam satu kolom; hierarki grup dan alignment membantu pembacaan.

Lapisan terdahulu yang tetap dilindungi ada dalam [AGENTS.md](../AGENTS.md): native harness compatibility dan live model probing, tiga tingkat RBAC/path jailing, Tasks Kanban, branding desktop/web, Coder non-root dan fallback sandbox. Detail infrastruktur lama ada di [ARCHITECTURE_AND_SETUP.md](ARCHITECTURE_AND_SETUP.md) dan [CODER_RUNNER_SETUP.md](CODER_RUNNER_SETUP.md). Jangan menganggap semua item roadmap dalam dokumen lama telah selesai.

Perbaikan kompatibilitas adapter berikutnya menonaktifkan Code Mode pada startup app-server Codex SDK yang memakai bridge tool Omnigent, agar model memanggil shell dan tool dinamis secara langsung tanpa helper JavaScript yang tidak tersedia. Kedua gate `code_mode` dan `code_mode_host` harus dinonaktifkan pada startup; override `thread/start` saja tidak efektif. Arahan pemanggilan langsung ditambahkan oleh komposer prompt framework khusus Codex SDK; adapter hanya mentranspor hasilnya. Sesi tanpa bridge tidak mendapat flag tambahan; bundle squad dan hak akses tidak diubah.

Perbaikan release gate yang sudah masuk commit lokal juga mencakup transport request Runner yang terautentikasi, fallback model native dengan ownership/provenance di `omnigent/models/model_fallbacks.py`, reissue cookie saat admin reset password sendiri, serta koreksi field owner/workspace dan probe OpenCode. Daftar rinci ada pada bagian 14 changelog.

## 7. Apa yang belum menjadi kesetaraan penuh dengan Multica

Squad builder, sub-agent nyata, explicit mention di tengah chat, completion inbox, dan progres UI sudah diimplementasikan. **Belum ada jaminan scheduler otomatis yang membagi setiap tugas ke seluruh anggota squad tanpa keputusan lead atau mention user.** Jangan menulis bahwa engine identik dengan Multica atau setiap member pasti aktif hanya karena squad dipilih.

Batas verifikasi juga harus dipertahankan: hasil tes komponen/API bukan bukti semua perilaku model nyata sempurna. Polling inbox berulang pernah terlihat dalam chat nyata; instruksi dan respons empty inbox diperbaiki. Uji nyata berikutnya berhasil menjalankan empat anggota squad dan mengembalikan hasil ke lead melalui dua pembacaan inbox; pengujian ini memakai delegasi eksplisit dari akun supervisor non-admin, bukan bukti bahwa semua alur mention/reconnect atau role akun sudah tervalidasi. Riwayat warning yang sudah tersimpan bukan bukti bahwa kode terbaru kembali gagal.

## 8. Panduan pemeliharaan upstream

- Pertahankan modul tambahan sebagai pemilik logika kustom; integrasi di file upstream dibuat sesempit mungkin.
- Saat upstream menawarkan fitur ekuivalen, bandingkan izin, retry, bundle preservation dan user-visible behavior sebelum menghapus overlay.
- Periksa signature helper, schema event, lifecycle notice, child identity, paging katalog, dan native instruction delivery setelah merge.
- Jalankan skenario pada [AGENT_HANDOFF.md](AGENT_HANDOFF.md), terutama akses negatif dan retry. Jangan hanya mengecek build berhasil.
- Konflik merge potensial terbesar ada di create/message routes, Runner app/lifecycle, prompt composition, ChatPage, renderer bubble, schema agent dan navigasi settings.
- Jangan mengubah portable `AgentSpec` untuk menaruh policy lifecycle framework. Simpan canonical instruction dan gate di modul framework pemiliknya.
- Source code, bundle data/config, database grants, UI build, dan Runner installation adalah unit berbeda. Upgrade satu unit tidak berarti yang lain sudah ikut berubah.
