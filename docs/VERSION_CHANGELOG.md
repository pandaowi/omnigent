# Dokumentasi Perubahan Versi & Changelog: Origin vs. IPLabs

Dokumen ini menyajikan perbandingan komprehensif antara **versi resmi upstream (Omnigent Origin)** dan **versi kustom platform kita (IPLabs Agent Platform)**, mulai dari rilis basis `v0.21.0` hingga upgrade terbaru **`v0.25.0-iplabs.1`**.

> **Status dokumentasi 15 Desember 2026 (upgrade `v0.25.0`):** Branch `upgrade/v0.25.0-with-custom-features` mengintegrasikan tag resmi upstream `v0.25.0` (**849 commit**: `179 feat`, `245 fix`, `23 perf`) di atas seluruh fitur kustom IPLabs. Detail commit dan inventaris fitur kustom tersimpan di [AGENT_HANDOFF.md](AGENT_HANDOFF.md) dan [CUSTOM_FEATURES.md](CUSTOM_FEATURES.md).

---

## 📌 1. Matriks Perbandingan Versi

| Parameter | Upstream Lama | Upstream Baru (Origin) | Versi Kustom Kita (IPLabs) |
|---|---|---|---|
| **Tag Versi** | `v0.24.0` | `v0.25.0` | **`v0.25.0-iplabs.1`** |
| **Tanggal Rilis** | 1 Desember 2026 | 9 Desember 2026 | **15 Desember 2026** |
| **Git Branch** | `v0.24.0` | `v0.25.0` | `upgrade/v0.25.0-with-custom-features` |
| **Branding Identitas** | Omnigent | Omnigent | **IPLabs Agent Platform** (Imani Prima) |
| **Ekosistem Runner** | Local/Generic Sandboxes | Local/Generic Sandboxes | **Coder Workspaces Multi-Runner** (`omnigent-runner-dev`, `frappe-dev`, `demo2`, dll.) |
| **Akses & Keamanan** | Admin / Non-Admin + Admin View Toggle | Admin / Non-Admin + Admin View Toggle | **3-Tier Enterprise RBAC** (Global Admin, Supervisor, Member) |
| **Isolasi Folder** | Shared Home Workspace | Shared Home Workspace | **Strict Path Jailing** (`~/workspaces/{divisi}/{username}`) |
| **Custom Agents & Squads** | Unified Settings Catalog | Unified Settings Catalog + Factory Roles | **`charcoal-ui` Wizard & Builder** (Runner Live Probe, Avatar Picker, Squad Assign Single Agent, Native Codex/OpenCode/AGY) |
| **Kolaborasi Agen** | Nested + Project Kanban | Factory Team/Mandate + Spaces (ex-Gadgets) | **Agent Teams Builder**, `@mention` Agent & Better-Paseo Kanban (`/tasks`) |
| **Status Verifikasi** | Upstream CI | Upstream CI | **TypeScript: 0 Error \| Web Build: OK \| Pytest RBAC & Prompt: 52/52 Passed \| Vitest Core/Custom (10 suites): 1,072 Passed (8 skipped)** |

---

## 🚀 2. Pembaruan Upstream Origin (`v0.24.0` ➔ `v0.25.0`)

### A. Major Upgrades (Pembaruan Utama Arsitektur)

1. **Project Factory — Team Role Templates, Mandate & MCP Endpoint (`#16318`, `#16336`, `#16345`, `#16749`, `#16190`)**
   - Team dialog dirombak dengan template role, tampilan KPI per role, serta kontrol jumlah helper paralel per role oleh owner/Manager.
   - Dukungan dialog persetujuan/penolakan proposal mandat agen (`#16345`), sign-off green check chip (`#16773`), serta endpoint MCP khusus Factory (`#16190`).
   - Integrasi otomatisasi Slack saat channel dikaitkan/dilepas (`#16031`) dan peringatan ke Lead jika tool call sesi diam selama 20 menit (`#16404`).

2. **Host-Owned Chrome Browser Tab (`#14770`, `#15902`–`#15905`)**
   - Menambahkan tab Chrome Browser yang berjalan di sisi host/runner per sesi, lengkap dengan deteksi profil yang membutuhkan sign-in, jendela sign-in profil interaktif, serta setup/reset profil langsung dari tab.

3. **Antigravity Native (`agy`) First-Class Tool Cards & Relay (`#14378`)**
   - Sesi `antigravity-native` kini merender tool card kelas satu dengan panel terminal shell + exit codes, link file workspace yang dapat diklik, ringkasan tool-run terlipat, dan payload MCP streaming penuh.

4. **Rename Internal `Gadgets` ➔ `Spaces` (`#15528`) & Vega-Lite Interactive Charts (`#13967`)**
   - Seluruh jalur `gadgets` (sidebar, navigasi, templates, SDK) bermigrasi ke `Spaces` dengan tetap mempertahankan nav kustom `Agents & Teams` dan Electron branding `IPLabs` (`0.25.0`, auto-updater upstream tetap dinonaktifkan).

### B. Minor Upgrades & UX Improvements (Peningkatan Antarmuka)

1. **Context Ring Breakdown Tray (`#13965`)**: Klik indikator context ring di composer untuk melihat rincian estimasi pengisi context window (system prompt, tools, attachments, riwayat chat, dan sisa ruang).
2. **Board Tool Rail, Nomor Tiket & Edit Judul Inline (`#16516`, `#16718`, `#16728`, `#16742`, `#16746`)**: Nomor tiket tampil di seluruh view Kanban, edit judul tiket inline via ikon pensil, serta panel Files/Team/Automations full-height di sisi board.
3. **Pull Request Cards, Status Filter & Diff Toolbar (`#13107`, `#16160`, `#16574`, `#16600`, `#16661`)**: Preview kartu PR di chat dengan pilihan buka di Omnigent/GitHub, filter status daftar PR, dan panel filter/pengaturan diff yang dirapikan.
4. **Kanban Working/Needs-Attention Preview (`#15860`) & Desktop Async Host Connection (`#16494`)**: Preview respons tampil di kartu Kanban aktif/butuh perhatian, plus peringatan disk host rendah (`#16399`) dan upload file via paste/drop ke terminal (`#16335`, behind flag).

### C. Performance & Bug Fixes (Stabilitas Sistem)

1. **Web Re-Render Skipping (`#15632`–`#15638`) & Git-Index File Search (`#16138`)**: Mengurangi re-render panel workspace, shell, header, dan tombol composer, serta membatasi pencarian *Go to File* ke index Git.
2. **Store & Automation Throughput (`#16596`, `#16099`, `#16279`, `#16479`, `#14882`)**: Copy fork percakapan memakai *chunked multi-row INSERT*, offload kerja DB scheduled-task/account, serta penjadwalan automations yang di-stagger dan fitur mute notifikasi per sesi/user.
3. **Antigravity, Codex & Subagent Fixes (`#16059`, `#16060`, `#14090`, `#16023`, `#15656`, `#16453`)**: Menjaga subagent chat tetap aktif saat scheduled wake, mencegah parent terbangun ganda, menjaga percakapan `/clear` agy, discovery skill global, serta mempertahankan `CODEX_DIRECT_TOOL_INSTRUCTION`, `AGENT_MENTION_COORDINATION_INSTRUCTION`, dan preview screenshot inline pada `ToolCard`.

---

## 📜 2B. Riwayat Pembaruan Sebelumnya (`v0.23.0` ➔ `v0.24.0`)

### A. Major Upgrades (Pembaruan Utama Arsitektur)

1. **Project Kanban Boards & Workflow Sharing (`#14374`, `#14391`, `#14395`, `#14404`)**
   - Klik nama project di sidebar untuk melihat seluruh sesi dalam format papan Kanban berdasarkan status (atau nonaktifkan di Settings).
   - Workflow dan automasi kini mendukung pembagian akses (*sharing*) serta riwayat eksekusi yang merangkum status Pull Request terkait (`#14302`).

2. **CodeMirror Composer Engine & Syntax Highlighting (`#14355`, `#14360`, `#14361`, `#14362`, `#14363`)**
   - Mesin input composer berbasis CodeMirror (diaktifkan via release flag) lengkap dengan pewarnaan `@mention`, perintah `/slash`, awalan `!` shell command, serta dukungan macOS readline keybindings.
   - Grid cell composer kini mendukung picker model/effort per sesi (`#14365`) dan menu `@` file/session yang seragam (`#14351`).

3. **Data Table Viewer (CSV, TSV, Excel, Parquet) (`#13812`, `#13912`)**
   - File `.csv`, `.tsv`, `.xlsx` (multi-sheet tab), dan `.parquet` langsung terbuka sebagai tabel interaktif yang dapat disortir dan difilter di panel viewer.

4. **Sandbox & Security Hardening (`#14014`, `#13743`, `#13755`)**
   - Pengetatan isolasi subproses Claude SDK via Linux bubblewrap / macOS Seatbelt dengan kontrol `egress_rules` & `mcp: {inherit: false, allow: [...]}` di `config.yaml`, serta dukungan `runner.sandbox_grants` (`#14345`).
   - Penambahan `@napi-rs/keyring` pada Electron desktop shell dengan tetap mempertahankan *rebranding* IPLabs dan menonaktifkan auto-updater upstream.

### B. Minor Upgrades & UX Improvements (Peningkatan Antarmuka)

1. **Browser Pane Annotate & Draw (`#14358`)**: Panel Browser desktop mendukung anotasi elemen dan coretan gambar (*draw*) untuk dikirim langsung ke agen bersama tangkapan layar.
2. **Session Mute (`#13486`)**: Bisukan notifikasi dan penanda belum dibaca (*unread*) per sesi secara individual dari menu sesi.
3. **Slash & GitHub PR Links Inline (`#14190`, `#14191`)**: Highlight perintah slash & `!` shell di pesan terkirim serta tautan otomatis `#1234` / `owner/repo#1234` ke Pull Request GitHub.
4. **Drag-and-Drop Session Nests (`#14405`)**: Pindahkan sesi masuk dan keluar dari *nest* melalui drag-and-drop maupun menu *Move session*.
5. **Responsive Touch Breakpoint 1180px (`#14329`) & `OMNIGENT_HIDE_COST=1` (`#12842`)**: Tata letak otomatis menyesuaikan layar tablet hingga 1180px dan mendukung penyembunyian biaya USD dengan tetap menampilkan jumlah token.

### C. Performance & Bug Fixes (Stabilitas Sistem)

1. **Lazy Mounting Tool Card (`ToolCard` `useMountOnFirstOpen`)**: Konten detail tool card dan group summary hanya di-mount saat dibuka, dipadukan dengan border/badge bergaya kustom IPLabs agar daftar chat panjang tetap ringan.
2. **Identity Recovery & Resilient Session Visibility (`#9284`, `#11015`)**: Pemulihan identitas `/v1/me` otomatis setelah gangguan transien (termasuk `subscribeIdentity` pada `MembersPage`, `SettingsPage`, dan `useIsAdmin`) serta menjaga sesi milik pengguna tetap tampil saat gateway sempat 403.
3. **Harness & Runner Reliability (`#9125`, `#11323`, `#13546`, `#14049`, `#14369`)**: Perbaikan antigravity relay MCP/browser/memory tools (`#14369`), urutan startup Codex tool relay (`#13546`), pemulihan sesi Codex setelah blokir safety (`#11323`), dan pencegahan replay base64 PDF setelah restart pada Claude Code (`#14049`).

---

## 📜 3. Riwayat Pembaruan Sebelumnya (`v0.22.0` ➔ `v0.23.0`)

### A. Major Upgrades (Pembaruan Utama Arsitektur)

1. **QuickPick Command & Session Palette (`⌘K` / `Ctrl+K`)**
   - **Apa ini:** Palet pencarian cepat terpadu dengan dukungan *fuzzy matching*, ranking multi-kata, dan navigasi penuh lewat keyboard (`#13652`, `#13644`).
   - **Keunggulan:** Memungkinkan perpindahan antar-sesi, pencarian perintah, dan navigasi menu secara instan tanpa menyentuh mouse.

2. **Unified Settings Search Catalog & Refactoring**
   - **Apa ini:** Seluruh halaman dan form pengaturan (Harnesses, Custom Agents, Credentials, Policies, Sharing, Members, Sandbox Integrations) kini dirender melalui katalog pencarian terpusat (`SettingsPage` refactor).
   - **Fungsi:** Mendukung fitur pencarian pengaturan instan dan menjaga konsistensi UI di seluruh bagian Settings.

3. **Dynamic Host-to-Sandbox Migration & Permission Mode Control**
   - **Host-to-Sandbox (`#11507`):** Kemampuan memindahkan sesi yang sedang berjalan dari runner host lokal ke sandbox baru.
   - **Permission Mode pada Sub-Agent (`#13721`):** Tool `sys_session_create` kini dapat mengatur *permission mode* langsung saat membuat sesi sub-agen baru.

### B. Minor Upgrades & UX Improvements (Peningkatan Antarmuka)

1. **Message Queue pada Busy Grid Cell (`#14350`)**: Pengguna dapat mengetik dan mengantrekan pesan baru langsung ke cell agen yang masih sibuk bekerja di tampilan Grid.
2. **Workspace Content Search by Default (`#13846`)**: Pencarian isi file (*full-text content search*) di dalam workspace aktif otomatis tanpa perlu konfigurasi manual.
3. **Clickable `omnigent://` Session Links (`#13543`)**: Tautan internal ke sesi lain yang disebut di dalam balon chat kini bisa langsung diklik untuk membuka sesi tujuan.
4. **Local PR Review Comments Context (`#12319`)**: Komentar review Pull Request lokal otomatis disuntikkan ke konteks percakapan agen.
5. **Browser Admin View Toggle (`#13650`)**: Admin memiliki kontrol cepat (*effective admin toggle*) untuk melihat antarmuka dari sudut pandang user biasa maupun admin.
6. **Playback Video Attachments di Tab Pull Requests (`#13701`)**: Dukungan pemutaran video lampiran GitHub langsung di dalam tab Pull Requests.

### C. Performance & Bug Fixes (Stabilitas Sistem)

1. **Tunnel Renewal Otomatis (`#9096`)**: WebSocket runner tunnel melakukan pembaruan (*renewal*) sebelum masa berlaku proxy habis.
2. **Process Tree Teardown pada Probe Timeout (`#9542`)**: Menghentikan seluruh pohon proses (*process tree*) jika probe readiness harness mengalami timeout agar tidak meninggalkan proses zombie.
3. **Peningkatan Stabilitas Native Codex & Claude**: Perbaikan kartu jawaban asinkron Codex (`#12600`), penjagaan input saat pre-turn settings gagal (`#13475`), dan pengiriman hasil akhir Stop hook Claude-native ke parent session (`#8979`).
4. **DB Read-Only Optimization (`#13480`)**: Sesi managed database read-only kini ditutup dengan single `ROLLBACK` untuk menekan overhead koneksi database.

---

## 📜 4. Riwayat Pembaruan Sebelumnya (`v0.21.0` ➔ `v0.22.0`)

Upstream menghadirkan **489 commit pembaruan** yang terbagi menjadi pembaruan besar (*Major*), pembaruan fitur (*Minor*), dan perbaikan stabilitas (*Bug Fixes & Performance*):

### A. Major Upgrades (Pembaruan Utama Arsitektur)

1. **Nested Sessions by Default (Sesi Agen Bertingkat Mandiri)**
   - **Apa ini:** Kemampuan agen untuk memecah tugas kompleks dan mendelegasikannya ke sub-agent otonom secara *native*.
   - **Keunggulan:** Sub-agent secara otomatis menggunakan checkout repositori, git branch, dan working directory yang sama (`#13579`), sehingga sub-agent tidak perlu melakukan clone ulang atau setting environment dari awal.

2. **Otonomi Agen dalam Manajemen Project & Sesi (`sys_session_update`, `sys_project_update`)**
   - **Apa ini:** Agen kini memiliki hak dan tool bawaan untuk mengorganisasi workspace kerja pengguna.
   - **Fungsi:** Agen dapat secara otomatis mengganti judul sesi agar sesuai konteks diskusi, menyematkan (*pin*) sesi penting, mengarsipkan sesi yang telah selesai, dan memindahkan sesi ke dalam folder project tertentu.

3. **AWS Lambda MicroVMs Sandbox Provider**
   - **Apa ini:** Penambahan modul provider runtime baru berbasis AWS Lambda MicroVMs (`lambda_microvm`).
   - **Fungsi:** Memungkinkan eksekusi sandbox komputasi cloud ephemeral dengan isolasi hardware tingkat tinggi tanpa membebani server lokal.

---

### B. Minor Upgrades & UX Improvements (Peningkatan Antarmuka)

1. **Interactive "Play" Action untuk Shell Snippet di Chat**
   - Setiap kali agen menampilkan kode perintah bash/shell di balon percakapan, muncul tombol interaktif **"Play"**.
   - Mengklik tombol ini akan langsung menempelkan dan mengeksekusi perintah tersebut ke terminal runner yang aktif tanpa perlu copy-paste manual.

2. **Edit Sent Message ke Composer**
   - Pengguna kini dapat mengklik tombol **Edit** pada prompt pesan yang sudah terkirim. Pesan akan ditarik kembali ke dalam kotak composer untuk disunting dan dikirim ulang.

3. **Live Status & Reconnect MCP Server di UI (`/mcp`)**
   - Halaman `/mcp` kini memantau status kesehatan koneksi setiap server MCP secara *real-time*.
   - Jika koneksi terputus, tersedia tombol **"Reconnect"** instan langsung dari halaman web tanpa perlu restart server atau runner daemon.

4. **Rendering Screenshot Workspace di Chat**
   - Tangkapan layar dari tool browser screenshot atau hasil rendering UI kini disajikan langsung dalam bentuk kartu thumbnail visual di percakapan.

5. **Navigasi Per-Commit & Review Persisten pada Pull Request**
   - Tab *Changes* kini mendukung navigasi diff commit-per-commit pada Pull Request yang aktif.
   - Status file yang sudah ditinjau (*viewed marks*) tetap tersimpan meskipun ada commit baru yang di-push ke PR.

6. **Pencarian File Lebih Cerdas**
   - Pencarian file di workspace kini mendukung opsi pencarian kata utuh (*Whole word*) dan algoritma ranking file berdasarkan bobot nama file yang relevan.

---

### C. Performance & Bug Fixes (Stabilitas Sistem)

1. **Offloading I/O Spawn Runner**: Operasi penulisan disk saat spawning proses runner kini dipisahkan dari async event loop utama, menjaga UI web tetap responsif saat agen menjalankan kompilasi program berat.
2. **Windowed Virtual Scrolling Sidebar**: Sidebar riwayat sesi menggunakan virtualisasi baris, sehingga membuka ratusan hingga ribuan riwayat chat tetap mulus tanpa lag memori.
3. **Peningkatan Memory & Budget Harness**: Perbaikan penanganan token budget dan recovery status pada Codex Native dan deduplikasi token report pada OpenCode 2.0.

---

## 🌟 3. Versi Kita Sendiri: Inovasi & Fitur Kustom IPLabs Platform

Di atas fondasi upstream, kita membangun **5 pilar inovasi kustom** yang disesuaikan khusus untuk kebutuhan enterprise Imani Prima dan integrasi Coder Workspaces:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        IPLABS AGENT PLATFORM (v0.22.0-iplabs.1)                        │
├──────────────────────────┬─────────────────────────────┬───────────────────────────────┤
│ 1. MULTICA CUSTOM AGENTS │ 2. 3-TIER ENTERPRISE RBAC   │ 3. AGENT TEAMS & KANBAN       │
│ - Runtime Host Selector  │ - Global Admin (Super)      │ - TeamCompositionCard UI      │
│ - Live Runner Model Probe│ - Supervisor (Kepala Divisi)│ - Preset Video Studio/Remotion│
│ - Native Codex/OpenCode  │ - Member (Staff Jailed)     │ - Tasks Kanban (Better-Paseo) │
│ - Antigravity AGY Engine │ - Strict Path Jailing       │ - Inline Image Zoom Preview   │
├──────────────────────────┴─────────────────────────────┴───────────────────────────────┤
│ 4. TOTAL REBRANDING IPLABS (Web UI, Theme Palette, Desktop Electron, Android)         │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 5. TOOLING & CODER INFRASTRUCTURE (Auto-start Daemon Tmux, Bubblewrap Fallback)        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Pilar 1: Multica-Style Custom Agents & Live Host Probing
* **Runtime / Runner Host Selector**: Pemilihan runner komputasi langsung pada dialog pembuatan agent (`CreateAgentDialog`). Sesi chat otomatis di-route ke runner yang bersangkutan via WebSocket reverse tunnel.
* **Harness Lokal Runner Native**: Mendukung eksekusi tanpa API key cloud per-token:
  - **Codex Native CLI**
  - **OpenCode Native CLI** (kompatibel `>=1.18.0,<2.0.0`)
  - **Antigravity CLI (AGY)** (termasuk katalog model mutakhir seperti Gemini 4 Argon)
* **Live Model Probing**: Opsi dropdown model di UI bukan hardcoded, melainkan di-probe langsung secara live dari CLI yang terpasang di runner terpilih.

### Pilar 2: Multi-Divisi & 3-Tier Enterprise RBAC
* **Tiga Tingkatan Hak Akses**:
  1. `Global Admin`: Akses penuh ke seluruh sistem, master data divisi, dan bypass direktori.
  2. `Supervisor`: Kepala divisi yang terisolasi hanya pada divisinya sendiri. Dapat mengundang member, mengatur runner divisi, dan reset password tanpa bisa melihat akun Global Admin atau divisi lain.
  3. `Member`: Staff divisi yang dibatasi menjalankan tugas pada runner divisinya.
* **Strict Workspace Path Jailing**:
  - Staff terkunci ketat pada direktori pribadinya: `/home/coder/workspaces/{divisi}/{username}/...`.
  - Backend menyelesaikan tilde resolution (`~`) dan memblokir upaya *directory traversal*.

### Pilar 3: Agent Teams & Visual Task Board (Better-Paseo)
* **Agent Teams Builder UI**: Tab visual khusus `Agent Teams` dengan kartu komposisi tim (`TeamCompositionCard`) untuk mengelola tim multi-peran (misal Architect, Coder, Reviewer).
* **Preset Kolaboratif**: Template bawaan seperti *Video Studio (Remotion)* dan kolaborasi multi-agent.
* **Better-Paseo Tasks Board**: Tampilan Kanban board modern di `/tasks` berdasarkan status run terakhir (`lastRunStatus`).
* **Enhanced Chat Inspection**: Timeline interaksi ringkas dengan fitur *inline image preview & click-to-zoom* untuk screenshot browser.

### Pilar 4: Total Rebranding ke IPLabs (Imani Prima)
* **Web UI**: Penggantian seluruh nama produk menjadi **IPLabs Agent Platform**, eliminasi flicker maskot lama, penggunaan logo dan favicon resmi IPLabs.
* **Tema Warna Kustom**: Palette tema eksklusif IPLabs (kombinasi warna emas `#ffaa07` dan background teal/dark `#061212`) serta scrollbar universal yang adaptif.
* **Desktop Shell (Electron)**: Metadata aplikasi `IPLabs` / `ai.iplabs.desktop`, ikon aplikasi macOS (`.icns`, DMG background), Windows (`.ico`), Linux, dan **penonaktifan auto-updater upstream** agar rilis upstream tidak menimpa build IPLabs.
* **Android Shell**: Pembaruan version code (`22` / `0.2.2`) dan ikon aplikasi.

### Pilar 5: Tooling & Infrastruktur Runner Coder
* **Otomasi Setup Satu Baris (`scripts/setup-coder-runner.sh`)**: Pembuatan UUID Host ID stabil, penulisan konfigurasi `config.yaml`, dan inisialisasi daemon background tmux dengan auto-reconnect loop.
* **Sandbox Container Fallback**: Fallback otomatis ke `os_env` unisolated jika bubblewrap (`bwrap`) mendeteksi ketiadaan izin nested container virtualization.
* **Instalasi Ringan (`OMNIGENT_SKIP_WEB_UI=true`)**: Memungkinkan runner menginstall daemon CLI Python tanpa harus memasang Node.js >= 22.

---

## 🛠️ 4. Pembaruan UI & Arsitektur Agent/Squad (`v0.23.0-iplabs.1` — 24 Nov 2026)

### A. Major Upgrades
1. **Redesign Halaman Agents & Teams Mengikuti `charcoal-ui` + Tema Omnigent**
   - **List View ([SettingsCustomAgentsSection.tsx](omnigent-repo/web/src/pages/settings/SettingsCustomAgentsSection.tsx)):** Tabel padat dengan status online, ikon harness asli (`ComposerAgentIcon`), avatar agent/squad (`AgentAvatar`), serta nama agent `whitespace-nowrap shrink-0` agar tidak terpotong.
   - **3-Step Create Agent Wizard ([CreateAgentWizard.tsx](omnigent-repo/web/src/pages/settings/CreateAgentWizard.tsx)):** Halaman penuh dengan sticky header/footer:
     1. *Choose runner*: Pencarian & daftar runner host yang dapat di-expand untuk memilih harness + indikator kesiapan.
     2. *Configure*: Avatar picker, nama bebas spasi, deskripsi, instruksi, MCP servers, dan live model picker.
     3. *Done*: Halaman konfirmasi agent siap pakai.
   - **Multica-Style Create/Edit Squad ([CreateTeamPage.tsx](omnigent-repo/web/src/pages/settings/CreateTeamPage.tsx)):** Halaman penuh `.ui-header` + `.ui-card` + `.ui-field` + `.ui-savebar` untuk menugaskan **Leader Agent** dan **Additional Members** dari daftar single agent terdaftar (mengecualikan tim lain dan wrapper harness bawaan).
   - **Native Sub-Agents Bundle ([agentBundle.ts](omnigent-repo/web/src/lib/agentBundle.ts)):** Pembuatan/edit Squad otomatis men-generate `tools.agents` dan folder `agents/<role>/config.yaml` + `AGENTS.md` nyata di dalam arsip `.tar.gz`.
2. **Dukungan `display_name`, `avatar`, `model`, dan `host_id` pada API Agent**
   - [schemas.py](omnigent-repo/omnigent/server/schemas.py), [builtin_agents.py](omnigent-repo/omnigent/server/routes/builtin_agents.py), dan [agent_config.py](omnigent-repo/omnigent/server/agent_config.py) mengekspose `display_name`, `avatar` (dari `config.yaml` `params`), `model`, serta `host_id` ke `/v1/agents` dan `/v1/agents/{id}/config` tanpa migrasi DB.
   - Seluruh tampilan (List, Detail, Picker, dan Chat Header [AgentInfo.tsx](omnigent-repo/web/src/components/AgentInfo.tsx)) menampilkan `display_name || name`, sedangkan `Identifier` di-generate otomatis dan disembunyikan dari form pembuatan.

### B. Minor Upgrades & UX Improvements
1. **Detail Agent & Editable Properties Rail ([AgentDetailView.tsx](omnigent-repo/web/src/pages/settings/AgentDetailView.tsx)):**
   - Layout 2 kolom (Overview kiri + Properties rail kanan) dengan edit inline untuk **Display name**, **Avatar**, **Runner** (picker 2 tingkat Host → Harness), dan **Model** (searchable picker).
2. **Avatar Karakter Hewan & Ikon ([AgentAvatar.tsx](omnigent-repo/web/src/components/AgentAvatar.tsx)):**
   - Tersedia 20 karakter hewan (`monkey`, `fox`, `lion`, `panda`, dll.) + 13 ikon garis SVG untuk Agent maupun Squad.
3. **Konsistensi Terminologi `Runner`:**
   - Seluruh label UI menggunakan istilah **Runner** (menggantikan *Runtime*).

### C. Bug Fixes & QA Verification
1. **Modal Settings (`AgentSettingsDialog`)**:
   - Memperbaiki ukuran modal yang sebelumnya menyusut di tab *MCP Servers* (`h-[min(640px,calc(100vh-4rem))]`), menghapus duplikasi baris Avatar di *Execution*, menghapus pemotongan footer (`DialogFooter` `-mx-6 -mb-6` diganti `<footer>` bersih), dan mengganti chip model `.slice(0, 5)` dengan searchable picker untuk seluruh model (Antigravity, Codex, Claude, dll.).
2. **QA Check**:
   - `oxlint`: **0 errors**
   - `pnpm tsc --noEmit`: **0 errors**
   - `pnpm build`: **Passed**

---

## 🛠️ 5. Hasil Verifikasi Integrasi Upgrade (`v0.22.0-iplabs.1`)

Proses merge upstream `v0.22.0` ke dalam branch kustom `upgrade/v0.22.0-with-custom-features` telah melewati serangkaian pengujian:

1. **Resolusi 22 File Konflik**:
   - Berhasil menyelaraskan dependensi versioning `pyproject.toml`, `version.py`, dan `uv.lock`.
   - Mengintegrasikan styling `ToolCard`, `Sidebar`, `NewChatDialog`, dan `SettingsPage` antara fitur baru upstream dan identitas IPLabs.
2. **Uji Validasi TypeScript**:
   - Perintah: `pnpm tsc --noEmit` di folder `web/`.
   - Hasil: **Zero Error (100% Bersih)**.
3. **Uji Validasi Backend RBAC Pytest**:
   - Perintah: `pytest tests/server/test_supervisor_rbac_and_workspace.py`.
   - Hasil: **4 dari 4 test lulus (100%)**, memvalidasi path jailing dan hak akses supervisor.
4. **Uji Build Produksi Web**:
   - Perintah: `pnpm build` di folder `web/`.
   - Hasil: **Sukses terkompilasi dalam 4.16 detik (`✓ built in 4.16s`)**.

---

## 📋 6. Panduan Singkat Deployment

Ketika akan merilis versi baru ini ke server, ikuti langkah berikut:

### Server Development (`192.168.7.70`):
```bash
ssh owi@192.168.7.70
cd ~/omnigent || cd ~/omnigent-repo
git fetch origin
git checkout upgrade/v0.23.0-with-custom-features
git pull origin upgrade/v0.23.0-with-custom-features
cd deploy/docker
docker compose -p omnigent up -d --build
```

### Server Production (`192.168.7.101`):
*(Setelah pengujian di server development dinyatakan stabil)*
```bash
ssh imani@192.168.7.101
cd ~/omnigent || cd ~/omnigent-repo
git fetch origin
git checkout upgrade/v0.23.0-with-custom-features
git pull origin upgrade/v0.23.0-with-custom-features
cd deploy/docker
docker compose -p omnigent-labs up -d --build
```


## 7. Agent and squad configuration safety (24 November 2026)

Version: `v0.23.0-iplabs.1` (fixes on the current integration branch).

| Area | Previous behavior | Updated behavior |
| --- | --- | --- |
| Agent edits | Rebuilt a minimal bundle | Partial edits retain skills, assets, child agents, executor settings, and MCP credentials |
| Squad assignment | Recovered members from display text | Persists registered agent IDs; unresolved legacy roles block saving until explicitly mapped |
| Squad bundles | Recreated member instructions and basic settings | Copies complete source bundles server-side, retaining resources and executable scripts |
| Model catalog | Read an absent label property | Uses the native display name with an ID fallback |

### Major

- Added server-side squad composition with source ownership checks and revision checks for updates.
- Kept private MCP values server-side while preserving complete member configurations. Only caller-owned agents can be copied; read-only server templates and other users' agents are rejected.

### Minor

- Shared identifier generation supports non-Latin display names.
- Squad selectors load subsequent catalog pages and retain stable source IDs.

### Fixes

- Profile, model, and Runner edits use configuration PATCH instead of reinstalling bundles.
- Failed saves retain drafts; cancellation asks before discarding changes.
- Corrected model search, Runner terminology, Settings catalog entries, and frontend type errors.
- Updated component scenarios to exercise the modal editor and added bundle preservation and ownership coverage.

### QA

- Focused backend suites: **123 passed**, including RBAC and squad ownership/revision checks.
- Focused frontend suites: **108 passed**.
- `tsc -b`: **passed**, no errors.
- Production web build: **passed**, 3.08 seconds.
- Focused Ruff and Oxlint checks: **passed**.
- Browser verification on development: **passed** for model search, non-Latin names, legacy-role validation, squad creation/update, and assignment preservation after a profile PATCH.
- One QA squad remains available for manual verification; no agent session was executed.
- Development was updated through file sync; production was unchanged.


## 8. Division access for administrator-managed agents (24 November 2026)

Version: `v0.23.0-iplabs.1` (additive platform enhancement).

| Area | Previous behavior | Updated behavior |
| --- | --- | --- |
| Agent and squad availability | Private owner installations | Administrator publishes selected installations to one or more divisions |
| Member access | Owner or session permissions | Current division membership grants discovery and use; source configuration stays owner-managed |
| Revocation | No division publication policy | Clearing assignments blocks new use even when the source has existing sessions |

### Major

- Added workspace-scoped division publication policies and administrator-only assignment endpoints.
- Integrated division grants with agent catalogs and session creation while retaining Runner, model, and workspace authorization.

### Minor

- Added **Assign divisions** to administrator-owned agent and squad Properties, with explicit load/save errors and revocation controls.
- Division members can view and select published configurations; edit, deletion, and private configuration endpoints remain restricted to the owner.

### Fixes

- Agent detail ownership now checks the creating user instead of treating every user-installed agent as caller-owned.
- Revocation and membership removal are evaluated against current membership rather than previous session access. Existing running sessions are not terminated.

### QA

- Focused backend route and enterprise RBAC suites: **76 passed**.
- Focused frontend catalog, squad, settings, and assignment scenarios: **97 passed**.
- `tsc -b`: **passed**; web build: **passed**, 3.96 seconds.
- Focused implementation Ruff and UI Oxlint checks: **passed**. The existing RBAC test file retains two unrelated unused-variable lint findings.
- Browser verification: administrator saved a selected division and reopened the dialog to confirm persistence.
- Development updated through file sync; production unchanged.


## 9. Member directory redesign (24 November 2026)

Version: `v0.23.0-iplabs.1`.

| Area | Previous presentation | Updated presentation |
| --- | --- | --- |
| Member directory | Decorative panels and dense action buttons | Theme-based header, compact summaries, searchable member table, and labeled actions |
| Access settings | Single wide form | Form with member Properties rail and save bar |
| Dialogs | Footer layout could clip controls | Bounded flex layout with scrolling content and separate footer |
| Execution settings | Nested profile, harness, and model controls | Separate Runner, access policy, and startup defaults sections |

### Major

- No backend or permission model changes.

### Minor

- Simplified the Members directory and member access settings using shared theme tokens.
- Kept divisions visible for administrators and added explicit filter and action labels.
- Reorganized execution settings with accessible policy radios, native harness icons, searchable model rows, and a separate startup harness/model selector.
- Replaced native dropdowns with Omnigent Select menus throughout member management, combined Role and Division with aligned, stacked labels, added Runner status indicators, and aligned action slots across rows.

### Fixes

- Distinguishes an empty allowed-model list from unrestricted model access.
- Removed unsupported active-user indicators; activity is represented by recorded sign-in time.
- Added accessible labels to invite URL and password result fields.

### QA

- Existing Members component scenarios: **15 passed**, including startup-model selection without changing unrestricted access and themed role filtering.
- Frontend `tsc -b`: **passed**, zero errors.
- Web build: **passed**, 3.35 seconds.
- Development updated through static UI sync; production unchanged.
- Two existing execution-setting lint findings remain outside the visual change.


## 10. Runner directory and access management (24 November 2026)

Version: `v0.23.0-iplabs.1`.

| Area | Previous presentation | Updated presentation |
| --- | --- | --- |
| Directory | Narrow machine list | Theme-based table with search, status filtering, owner, reported harnesses, and aligned access actions |
| Access dialog | Native division dropdown and cramped footer | Omnigent Select, separate division/member sections, scrolling content, and fixed footer |
| Assignment loading | Null responses appeared to keep loading | Retryable error state; late responses from a different Runner are ignored |

### Major

- No backend or authorization model changes.

### Minor

- Added searchable Runner directory and connection-state filter using existing UI primitives.
- Clarified direct versus division access and displayed only harnesses reported ready by the Runner.

### Fixes

- Empty model allowlists display as no models allowed, distinct from unrestricted policies.
- Assignment mutation failures and loading failures provide explicit feedback.
- Reused the identity-aware administrator hook and routing abstraction.

### QA

- Focused Runner component scenarios: **5 passed**.
- Frontend `tsc -b`: **passed**, zero errors; corrected unsupported test selector options.
- Focused Oxlint: **passed**.
- Web build: **passed**, 3.46 seconds.
- Development updated through UI file sync; production unchanged.


## 11. Division management presentation and navigation (25 November 2026)

Version: `v0.23.0-iplabs.1`.

| Area | Previous behavior | Updated behavior |
| --- | --- | --- |
| Navigation | Administrator-supervisor accounts saw two division entries | Administration takes precedence for admins; supervisors retain My Division |
| Directory | Stacked division cards | Searchable table, supervisor and Runner summaries, aligned actions |
| Division dialogs | Native selects and inconsistent footers | Theme-aware Omnigent Select, scrolling bodies, separate footers |

### Major

- No backend or permission-model changes.

### Minor

- Matched the Members and Runners layouts using existing theme tokens.
- Preserved membership management, supervisor designation, and Runner/model allocation in focused dialogs.

### Fixes

- Prevents saving an empty selected-model policy that the existing API would interpret as unrestricted access.
- Clears previous member drafts on opening a different division and updates open Runner allocations after removal.
- An unavailable account list no longer discards successfully loaded division and Runner data.

### QA

- Division component scenarios: **5 passed**; focused navigation scenarios: **2 passed**.
- Frontend `tsc -b`: **passed**, zero errors.
- Focused Oxlint and frontend build: **passed**.
- Development updated through UI file sync; production unchanged.


## 12. Registered-agent mentions in running chats (25 November 2026)

Version: `v0.23.0-iplabs.1` (additive application feature).

| Area | Previous behavior | Updated behavior |
| --- | --- | --- |
| Composer @ popup | Files and existing sessions | Adds accessible registered individual agents; teams are excluded |
| Assistance | Required an existing child or manual delegation | Send creates a user-authorized child and posts the explicit task |
| Results | Tool-spawned workers used the parent inbox | User-added child turns also register for status fan-out and inbox delivery |

### Major

- Reused existing child-session creation, event delivery, authorization, workspace inheritance, and sub-agent completion mechanisms. No new queue or database table.
- Server-side invitation validation rejects team targets and requires a registered agent beneath a parent chat.

### Minor

- Agent choices appear in the themed mention popup and support the existing keyboard selection and draft-token behavior.
- A selected agent runs only when the user sends the request; the primary agent stays bound to the chat.
- Agent catalogs include paginated owned, server, and division-shared entries and exclude the currently bound agent. Individual agents must be accessible independently of any shared team.

### Fixes

- Failed dispatch preserves the composer draft; uncertain message delivery reuses the child and stable event ID. Uncertain creation is not automatically repeated.
- Policy-denied messages are surfaced as failures rather than reported as dispatched.
- Successful sends release the dispatch cache so a later identical request can start fresh work.
- Explicitly invited child sessions publish discovery events and join existing completion tracking.

### QA

- Focused backend, child recovery, session creation, and enterprise RBAC suites: **93 passed**.
- Frontend mention, composer, and dispatch scenarios: **93 passed** across focused runs.
- Frontend `tsc -b`: **passed**, zero errors.
- Focused backend Ruff and UI Oxlint: no errors; sequential pagination/dispatch retains await-in-loop warnings.
- Frontend build: **passed**, 3.18 seconds.
- Development server and its connected development Runner were updated with backups; production unchanged.
- Verification used isolated API/component tests and Runner import/connection checks; no live model task was executed.


## 13. Members grouped by division and role (25 November 2026)

Version: `v0.23.0-iplabs.1` (additive directory enhancement).

| Area | Previous behavior | Updated behavior |
| --- | --- | --- |
| Administrator directory | Flat member table | Global Admins, alphabetical divisions with Supervisors / Members, then unassigned accounts |
| Supervisor directory | Scoped accounts with all membership metadata | Managed division branches and membership metadata only |
| Multi-division roles | One account-wide role label | Role reflects each division; totals count unique accounts |

### Major

- Division sections can be expanded or collapsed while preserving existing member access actions and themed table alignment.

### Minor

- Search and division / role filters operate on the grouped hierarchy. Supervisor division filters and summary counts follow managed scope.

### Fixes

- Memberships outside a supervisor's managed divisions are omitted from the accounts API response, including shared members' unrelated roles.

### QA

- Member grouping and component scenarios: **21 passed**.
- Focused account-list HTTP scenarios: **3 passed**; enterprise RBAC and workspace scenarios: **5 passed**.
- Frontend `tsc -b`: **passed**, zero errors; production build: **passed**, 4.04 seconds.
- Focused UI lint reports two existing findings in execution settings (`no-useless-assignment`, `no-dynamic-delete`); neither is introduced by grouping.
- Development delivery uses backed-up backend and UI file sync; production remains unchanged. Verification used component and API tests without launching a browser.


## 14. Release hardening and themed directory icons (25 November 2026)

Version: `v0.23.0-iplabs.1` (maintenance release on the existing integration branch).

| Area | Before | After |
| --- | --- | --- |
| Directory icons | Mostly neutral icons | Theme-driven gold, link blue and member green across Members, Divisions, Runners and Agents & Teams |
| Agent mention on HTTP | Native UUID call can throw | Existing portable UUID helper generates stable dispatch IDs |
| Release gates | Legacy lint and typing findings | Ownership, annotations, request transport and formatting aligned with repository checks |

### Major

- Preserves division access, custom agents, squad composition and chat delegation on the integrated upstream base.

### Minor

- Existing offline native model catalogs are owned centrally with provenance; live CLI discovery remains preferred.
- Registered-agent pagination and dispatch remain sequential where cursor and idempotency dependencies require it.

### Fixes

- Agent mentions work when the browser does not expose native `crypto.randomUUID`; retries retain stable IDs and avoid duplicate child creation.
- Admin self password reset reissues the current session using the authenticated caller ID.
- Corrected owner-field references in scheduled workspace resolution, applied existing workspace enforcement to non-admin session mutations, and reused the existing OpenCode CLI model probe.
- Runner administration requests use the authenticated application transport.

### QA

- Focused backend release scenarios: **216 passed**; fallback and password-reset regressions: **6 passed**.
- Focused frontend release scenarios, including HTTP mention, UUID helper and navigation: **197 passed**.
- Scheduled workspace regressions: **10 passed**.
- Backend typing: zero errors. Frontend typing and lint run through required commit/push hooks.
- Production database, application data and prior image were backed up during release preparation. The push was rejected by the required reference-policy hook; the application branch/image rollout did not proceed. The user deferred production and kept the fixes in development. Future production delivery is intended to use the fork integration branch through Git.


## 15. Direct agent assignment and mention collaboration fixes (25 November 2026)

Version: `v0.23.0-iplabs.1` (additive access controls and development fixes).

| Area | Before | After |
| --- | --- | --- |
| Agent use grants | Division membership | Division membership or explicit user assignment; ownership and configuration remain separate |
| Closed updates socket | Close can raise a disconnect traceback | Normal disconnect is absorbed and a reconnect receives a fresh snapshot |
| Mention completion | Missing dispatch name renders a generic label and trailing slash | Persisted mention display name, metadata recovery fallback, and readable completion labels |
| Parent response | Can answer before the mentioned agent finishes | Canonical framework guidance requests a brief acknowledgement followed by a consolidated result |

### Major

- Administrators can assign their registered agents or teams directly to individual users through a separate Assign users dialog. Division and user grants are additive and independently revocable.
- Direct recipients can discover and use the agent, with existing Runner, model and workspace restrictions. They cannot edit or retrieve its configuration.

### Minor

- Shared-agent listings cover both direct assignments and divisions. Sharing a chat does not publish a managed agent to the recipient or bypass an explicit revocation.
- Parent coordination remains in the runtime prompt composer; harness adapters only transport the composed instructions.

### Fixes

- WebSocket cleanup tolerates an already-disconnected client; existing client backoff and re-watch behavior is retained.
- Mention labels survive session initialization and restart recovery; older invitations recover the display name from agent metadata when available.

### QA

- Focused backend WebSocket, recovery, prompt, agent access and enterprise RBAC scenarios: **164 passed**.
- Focused frontend access assignment, mentions, reconnect and catalog scenarios: **52 passed**.
- Backend and frontend type checks: **passed**, zero errors. Focused Ruff and Oxlint: **passed**.
- Frontend build: **passed**, 4.37 seconds.
- Development server and its supervised Runner receive backed-up file updates. No live model task or browser verification was started. Production and Git publishing remain deferred.


## 16. Repeat mentions and parent Runner recovery (25 November 2026)

Version: `v0.23.0-iplabs.1` (mention dispatch fixes).

| Area | Before | After |
| --- | --- | --- |
| Repeated mention | Fixed child title can collide under the same parent | Each new dispatch uses its existing stable ID in the internal title; retries retain their child |
| Stale parent binding | Child can inherit an offline Runner and fail after creation | Existing Runner recovery runs before persistence for host-bound mention parents |
| Display | Internal uniqueness title | Mentioned agent and readable task label |

### Major

- No new execution queue or Runner protocol; reuses parent recovery and child authorization.

### Minor

- Recovering a host-bound parent requires edit access. An unavailable Runner fails before a new child is persisted.

### Fixes

- Prevents repeated mentions from failing the parent/title uniqueness constraint while preserving stable message IDs and ambiguous-delivery safeguards.

### QA

- Focused creation, recovery and display scenarios: **8 passed**; mention dispatch scenarios: **9 passed**.
- Frontend/backend type checks: **passed**. Focused Ruff: no errors, with an existing malformed-noqa warning in the helpers module.
- Development update uses backed-up source and UI synchronization; production remains deferred. Live model execution is observed only after the user resubmits their request.


## 17. Readable agent assistance in chat (25 November 2026)

Version: `v0.23.0-iplabs.1` (mention picker and delegated-work UX).

| Area | Before | After |
| --- | --- | --- |
| Mention catalog | Identical owned/shared copies appear repeatedly | Same-name, same-digest copies collapse; distinct bundles remain selectable |
| Sent message | Dispatch footer prevents marker restoration | Clickable mention and a task card; runtime hints stay out of visible/copy/edit text |
| Task visibility | Technical session markers | Agent identity, existing task summary and shared live child status |
| Waiting | Empty inbox can encourage repeated tool calls | Explicit end-turn guidance until automatic completion notification |

### Major

- Reuses existing mention pills, child-session cache, status classification and agent panel navigation for an assistance card in the user's message.

### Minor

- Catalog entries identify owned, assigned or server sources with harness/model context. Native harness wrappers and teams are excluded.
- Deduplication uses the registered immutable bundle digest; it does not merge distinct versions or delete stored agents.

### Fixes

- The generated dispatch suffix and tagged-session hint are removed together for reading, copying and draft recall. User-authored literal text remains intact.
- Pending child work adds canonical automatic-wake guidance to an empty inbox response; other empty-inbox results retain their existing behavior.

### QA

- Focused message rendering, status cards, mention parsing and catalog scenarios: **109 passed**.
- Recovery, prompt and agent API scenarios: **131 passed**.
- Frontend/backend type checks: **passed**, zero errors; focused Ruff and Oxlint: **passed**.
- Frontend build: **passed**, 3.46 seconds. No browser or live model task was started.
- Development receives backed-up UI/server updates and incremental Runner patches while idle. Production remains deferred.

## 18. Dokumentasi handoff dan inventaris fork (26 November 2026)

Versi source tetap `v0.23.0-iplabs.1`; perubahan ini hanya dokumentasi.

### Perubahan

- Menambahkan `CUSTOM_FEATURES.md`: memisahkan fondasi upstream, lapisan fork terdahulu, dan pengembangan terbaru; merinci kontrak bundle/squad, assignment, mention, progres serta titik integrasi yang perlu dijaga saat upgrade.
- Menambahkan `AGENT_HANDOFF.md`: status commit dan working tree, penolakan push, production yang ditunda, sinkronisasi development/Runner, hasil QA historis, batas perilaku, dan langkah uji lanjutan.
- Menautkan kedua dokumen dari `AGENTS.md` dan memberi penanda historis pada panduan arsitektur. Memperjelas bahwa persiapan backup production bukan keberhasilan rollout.
- Menegaskan scheduler otomatis penuh setara Multica belum selesai; source, konfigurasi/data aplikasi, UI build dan instalasi Runner harus ditangani sebagai unit berbeda.

### Verifikasi dan pengiriman

- Memeriksa Git lokal dan rujukan file/dokumen; hasil QA aplikasi tetap merujuk run sebelumnya, bukan tes ulang pada tanggal dokumentasi ini.
- Tidak ada perubahan aplikasi, build, browser verification, deployment, commit atau push dalam pekerjaan dokumentasi ini.
- Salinan changelog di direktori induk diperbarui bersama dokumen ini.


## 19. Supervisor Members dan mention pada chat baru (26 November 2026)

Versi source tetap `v0.23.0-iplabs.1`; perbaikan tambahan pada lapisan fork.

### Perubahan dan perbaikan

- Mengembalikan menu Members pada Division Management untuk supervisor. Admin tetap memakai navigasi Administration; member biasa tidak mendapatkan menu pengelolaan. Pengaman halaman dan backend tetap membatasi supervisor ke divisi kelolaannya.
- Halaman New Chat memakai katalog, popup loading/error, filter individual agents dan pemilihan tag yang sama dengan chat berjalan. Team dan native wrappers tetap dikecualikan; memilih tag belum mengeksekusi agent.
- Pengiriman pertama menunggu parent memiliki ID server, lalu resolve tag registered agent menjadi child session sebelum mengirim pesan parent. Initial input pada managed create ditunda ke jalur send untuk pesan yang memerlukan dispatch tersebut, sehingga ID placeholder tidak dikirim ke model.
- Dispatch sebagian memakai cache berdasarkan stable message ID agar retry tidak membuat child baru. Penolakan create tidak meneruskan pesan parent dan draft dapat diperbaiki/dikirim ulang; marker literal tanpa hint tetap merupakan teks pengguna.
- Memperbarui inventaris fitur dan handoff agar penghapusan menu Members sebelumnya tidak disalahartikan sebagai perilaku terbaru.

### QA

- Settings navigation dan agent-mention helper: **67 passed**.
- New Chat mention scenarios: **13 passed**, termasuk pemilihan registered agent sebelum session tersedia.
- Store first-send ordering dan navigate-first scenarios: **54 passed**, termasuk parent baru/existing serta penolakan child create. Angka ini tidak menjumlahkan run tes yang diulang selama diagnosis.
- Focused Oxlint: lulus; UI build: lulus, 4.64 detik.
- Frontend `tsc -b`: lulus, nol error. Tidak menjalankan browser atau task model nyata.
- UI development disinkronkan dengan backup lalu container dimuat ulang; health 200 dan hash script yang disajikan cocok dengan build lokal. Production tetap ditunda; tidak ada commit atau push untuk follow-up ini.


## 20. Memisahkan resource divisi dan pengelolaan pengguna (26 November 2026)

Versi source tetap `v0.23.0-iplabs.1`; perubahan tambahan pada lapisan administrasi fork.

### Perubahan

- Divisions/My Division menampilkan ringkasan divisi, jumlah anggota, supervisor, Runner/model, serta agent/team yang diassign ke divisi. Form tambah/hapus anggota dan promosi role dikeluarkan dari halaman ini.
- Tombol Manage members membuka Members dengan `?division=<id>`. Filter mengikuti URL, dan undangan dari filter divisi memakai divisi tersebut sebagai pilihan awal.
- Members menjadi tempat terpusat untuk membership dan role divisi, undangan akun, serta akses Runner/model individual. Kontrol membership tambah/ubah/hapus tetap admin-only mengikuti API yang sudah ada; supervisor tidak mendapat hak promosi atau assignment baru.
- Endpoint resource divisi tambahan menggunakan policy grant yang sudah ada; hanya admin atau supervisor divisi yang bersangkutan dapat membacanya. Grant langsung user tidak dianggap sebagai grant divisi, dan pencabutan langsung tercermin pada hasil.
- Alokasi Runner/model divisi tetap di Divisions; pengaturan akses individual tetap di Members. Layout dan ikon memakai komponen/token tema Omnigent.

### QA dan status

- Divisions dan Members component scenarios: **26 passed**, mencakup tautan/filter divisi, pemindahan form, tambah/ubah/hapus membership, dan pembatasan supervisor.
- Focused assignment API dan supervisor/workspace RBAC: **6 passed**, termasuk anonymous/member/other-division denial, admin access, missing division dan revocation.
- Frontend `tsc -b` dan backend Pyrefly: nol error; Ruff dan focused frontend Oxlint lulus. UI build lulus, 4.04 detik.
- Source server dan UI development disinkronkan setelah backup, pengecekan hash source sebelum penimpaan, compile/import check dan restart. Health 200 dan hash script yang disajikan cocok dengan build lokal; Runner tidak dipatch dalam perubahan ini.
- Tidak ada browser verification atau task model nyata. Production tetap ditunda; follow-up belum dicommit atau dipush.


## 21. Verifikasi langsung delegasi squad (26 November 2026)

Tidak ada perubahan versi atau source aplikasi; ini hasil QA langsung di development.

- User menyediakan sesi login akun supervisor divisi non-admin. Tim Land of Dawn dipilih dari New Chat, lalu lead diminta menjalankan empat anggota melalui agent tools squad.
- Kagura, Johnson, Lolita dan Sun masing-masing menyelesaikan child nyata dan mengembalikan marker berbeda, direktori kerja terisolasi serta user sistem non-root. UI menampilkan keempat child Done dan lead merangkum seluruh hasil dengan `ALL_FOUR_RETURNED` setelah menerima completion dan membaca inbox.
- Satu pemanggilan batch awal gagal dengan `TypeError: tools.exec_command is not a function`; lead pulih melalui pemanggilan langsung. Hasil akhir lulus untuk alur delegasi eksplisit yang diuji, dengan catatan pemulihan tersebut.
- Batas pengujian: akun yang dipakai berstatus Supervisor, bukan role Member biasa; tugas hanya pemeriksaan shell singkat. Ini tidak membuktikan scheduler otomatis setara Multica atau seluruh variasi mention, reconnect dan model/harness.
- Tidak mengubah akses, source atau konfigurasi agent, dan tidak menjalankan deployment, commit maupun push. Production tetap ditunda.


## 22. Codex SDK direct tool compatibility (26 November 2026)

Versi source tetap `v0.23.0-iplabs.1`; perbaikan adapter, tanpa perubahan bundle atau izin squad.

### Perbaikan

- Adapter Codex menambahkan `-c features.code_mode=false` dan `-c features.code_mode_host=false` saat proses app-server dimulai jika sesi memakai bridge tool Omnigent. Ini menutup jalur JavaScript Code Mode yang tidak menyediakan helper native `tools.exec_command`.
- Prompt framework di `runtime/prompt.py` memberi arahan pemanggilan langsung khusus harness Codex SDK, setelah instruksi pengguna. Native Codex dan harness lain tidak menerima arahan ini; adapter hanya mengirim prompt yang sudah dikomposisi.
- Shell native, tool dinamis dan negosiasi namespace untuk hasil image tetap dipertahankan. Sesi tanpa bridge tidak mendapat flag tambahan, dan konfigurasi global/bundle tidak diubah.
- Memperluas skenario negosiasi tool yang sudah ada dengan bridge/non-bridge dan assertion argv startup; skenario MCP fallback/relaunch serta native shell tetap dipakai.

### QA dan delivery

- Regresi adapter terfokus: **25 passed, 2 subtests passed**. Komposisi prompt: **36 passed**, termasuk gate Codex SDK versus native/harness lain dan urutan framework setelah instruksi pengguna. Pemeriksaan tipe backend nol error dan Ruff lulus.
- Patch kecil dipasang dengan hash/context check dan backup pada server development serta instalasi Runner development yang lebih lama. Tidak menimpa seluruh adapter Runner dengan source versi baru. Compile/import check lulus; proses Runner dimuat ulang melalui supervisor yang sudah ada setelah seluruh sesi yang tercatat idle.
- Percobaan `thread/start` tidak efektif; startup legacy flag saja masih gagal pada giliran lanjutan karena `code_mode_host` aktif. Kedua flag startup kemudian menolak Code Mode, tetapi run keempat masih mencoba batch dan menerima `code-mode host is disabled` sebelum pulih. Arahan tool framework ditambahkan agar model memakai interface yang tersedia; percobaan tersebut tidak dianggap run bersih.
- Run final `LOD-20261126-05`: lead dan empat child selesai/idle, UI menampilkan empat Done dan rangkuman `ALL_FOUR_RETURNED`. Output shell native kelima agent berstatus keluar 0; empat marker berbeda, workspace yang diwariskan dan user non-root terverifikasi pada rollout, bukan hanya narasi model.
- Lima rollout run final tidak mengandung pemanggilan Code Mode `exec`, `TypeError`, helper yang bukan fungsi, atau penolakan host Code Mode. Lead memakai empat pemanggilan `sys_session_send` langsung dan mengumpulkan empat hasil melalui inbox. Tidak ada intervensi, follow-up tambahan atau child duplikat dalam run final.
- Batas hasil: akun uji adalah Supervisor App Dev non-admin, bukan role Member biasa. Lead sempat memakai empat pemanggilan sleep dan dua pemeriksaan child sebelum pembacaan inbox terakhir; ada jeda pengumpulan hasil. Perbaikan ini tidak mengklaim scheduler otomatis atau penantian event sudah optimal. Production tetap ditunda.
- Kedua flag startup teramati pada proses Runner development; server sehat HTTP 200 setelah sync/reload dan setelah seluruh sesi uji idle.
- Tidak ada perubahan UI sehingga tidak menjalankan ulang build frontend. Production tetap ditunda; tidak ada commit atau push untuk follow-up ini.


## 23. Tipografi dan layout aktivitas chat lebih ringkas (26 November 2026)

- Ukuran teks jawaban di transcript satu tingkat di bawah ukuran UI, minimum 12px, dengan line-height 1.6 dan heading lebih proporsional; preferensi Appearance tetap dipertahankan.
- Penanda aktivitas sub-agent rata kiri tanpa hairline atau kartu terpusat. Judul tool memakai sans untuk label, monospace untuk perintah; bingkai, bobot teks dan jarak diperhalus. Label/status aktivitas memakai skala sekunder tersendiri.
- Kartu bantuan mention berada dalam satu panel dengan pemisah baris; pada layar sempit status berada di bawah identitas/tugas agar tidak menekan teks. Ini perapihan presentasi, bukan deduplikasi event atau scheduler baru; notice dan log tool tetap tersedia.
- Build UI lulus 4.04 detik untuk artefak development. Tidak menjalankan tes, typecheck atau browser tambahan untuk perubahan styling ini. UI disinkronkan ke development dengan backup; production tetap ditunda. Tidak ada commit/push.


## 24. Read inbox dengan hasil Markdown per agent (26 November 2026)

- Menambahkan body `Results` untuk tool `sys_read_inbox`, termasuk nama MCP platform, melalui registry tool yang sudah ada. Payload model, backend dan lifecycle tidak diubah; tab Raw tetap memakai jalur data asli yang sama.
- Wrapper completion lama dipisahkan menjadi panel berjudul tugas dengan status Completed/Failed/Cancelled; ID internal tidak menjadi judul. Isi memakai renderer Markdown chat dengan HTML literal, sehingga tabel, daftar dan kode terbaca tanpa menjalankan markup mentah. Format tidak dikenal dan JSON terstruktur tetap tersedia melalui fallback, error tool tetap terlihat.
- Parser menangani hasil banyak agent, cancellation dengan output parsial, completion tanpa output, bracket/link dalam Markdown dan perbaikan terbatas untuk narasi lama yang menempel ke header tabel; fenced code dipertahankan.
- Tes parser, registry dan integrasi ToolCard inbox: **18 passed**, 75 skenario lain tidak dipilih pada run terfokus. Frontend `tsc -b` dan lint terfokus lulus; build lulus 4.51 detik.
- Run awal seluruh file ToolCard bersama parser/registry: **87 passed, 5 failed**. Lima kegagalan berada di luar skenario inbox: ekspektasi class tipografi, whitespace/jumlah baris edit/write dan warna/tema terminal. Tidak mengubah ekspektasi atau implementasi unrelated untuk membuat run hijau.
- Artefak UI disinkronkan ke development dengan backup dan restart setelah sesi idle. Tidak menjalankan browser atau model nyata; production tetap ditunda. Tidak ada commit/push.


## 25. Memperbaiki lima kegagalan tes ToolCard (26 November 2026)

- Ekspektasi ukuran aktivitas dan warna diff pada header mengikuti desain ringkas saat ini. Warna panel diff tetap diperiksa terpisah; tidak menghapus assertion perilaku.
- Memperbaiki whitespace pada label aksi/path serta pemisah angka penambahan/penghapusan, sehingga teks DOM dan pembacaan aksesibel tidak menempel meskipun jarak visual memakai CSS.
- Tes terminal menggunakan provider tema eksplisit, tanpa mengasumsikan default terang. Mencakup app light/dark, terminal auto, pin ke skema berlawanan, warna seleksi dan perubahan kembali ke auto secara live. Reset preferensi dibungkus act agar tidak menimbulkan warning update di luar React.
- Seluruh file ToolCard, registry dan parser inbox: **95 passed**, tidak ada kegagalan atau skip. Build UI lulus 4.30 detik. Hasil ini menggantikan status lima kegagalan pada bagian 24 tanpa mengubah catatan run historis.
- Frontend `tsc -b` dan lint terfokus lulus. UI disinkronkan ke development dengan backup lalu container dimuat ulang setelah memastikan tidak ada sesi aktif/menunggu. Production tetap ditunda; tidak ada commit atau push.


## 26. Diagnosis upload foto pada AGY production (26 November 2026)

- Pemeriksaan baca-saja mengaitkan error delivery dengan Runner sesi production yang dilaporkan. Bridge terpasang masih memakai pencocokan needle pada satu baris; payload attachment yang membungkus ke beberapa baris terlihat di composer tetapi tidak dianggap berhasil dipaste, sehingga Enter tidak dikirim.
- Reproduksi sintetis dengan header Attached dan path foto yang membungkus menghasilkan false pada matcher Runner production lama. Source lokal sudah memiliki matching lintas baris; menambahkan skenario regresi foto pada fixture composer yang sudah ada, termasuk penolakan composer kosong dan baseline yang tidak berubah.
- Tes terfokus bridge: **13 passed**, 142 deselected; Ruff lulus. Ini tes pencocokan/pengaman paste, bukan upload/model vision nyata atau pembuktian bahwa model memproses gambar.
- Pemeriksaan Runner development menunjukkan helper pencocokan lintas baris dan multi-needle juga belum terpasang di instalasi AGY tersebut. Status pengiriman fix Codex/UI sebelumnya tidak berarti bridge AGY ikut diperbarui.
- Tidak mengubah source/config/data pada server production maupun development, tidak me-restart sesi/Runner dan tidak mengirim ulang permintaan pengguna. Production tetap ditunda. Perbaikan source yang sudah ada perlu pengiriman bridge terarah sebelum dinyatakan tersedia pada server.
