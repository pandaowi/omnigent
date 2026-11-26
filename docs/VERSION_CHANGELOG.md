# Dokumentasi Perubahan Versi & Changelog: Origin vs. IPLabs

Dokumen ini menyajikan perbandingan komprehensif antara **versi resmi upstream (Omnigent Origin)** dan **versi kustom platform kita (IPLabs Agent Platform)**, mulai dari rilis basis `v0.21.0` hingga upgrade terbaru **`v0.23.0-iplabs.1`**.

> **Status dokumentasi 26 November 2026:** versi fork di bawah adalah identitas source, bukan konfirmasi versi production. Push terakhir ditolak hook; production ditunda atas keputusan user. Detail commit, working tree, development sync dan batas verifikasi ada di [AGENT_HANDOFF.md](AGENT_HANDOFF.md). Inventaris terpisah dari upstream ada di [CUSTOM_FEATURES.md](CUSTOM_FEATURES.md).

---

## 📌 1. Matriks Perbandingan Versi

| Parameter | Upstream Lama | Upstream Baru (Origin) | Versi Kustom Kita (IPLabs) |
|---|---|---|---|
| **Tag Versi** | `v0.22.0` | `v0.23.0` | **`v0.23.0-iplabs.1`** |
| **Tanggal Rilis** | 12 November 2026 | 18 November 2026 | **24 November 2026** |
| **Git Branch** | `upstream/release/v0.22.0` | `v0.23.0` | `upgrade/v0.23.0-with-custom-features` |
| **Branding Identitas** | Omnigent | Omnigent | **IPLabs Agent Platform** (Imani Prima) |
| **Ekosistem Runner** | Local/Generic Sandboxes | Local/Generic Sandboxes | **Coder Workspaces Multi-Runner** (`frappe-dev`, `demo2`, dll.) |
| **Akses & Keamanan** | Admin / Non-Admin biasa | Admin / Non-Admin biasa + Admin View Toggle | **3-Tier Enterprise RBAC** (Global Admin, Supervisor, Member) |
| **Isolasi Folder** | Shared Home Workspace | Shared Home Workspace | **Strict Path Jailing** (`~/workspaces/{divisi}/{username}`) |
| **Custom Agents** | List kustom standar | Unified Settings Catalog | **Multica-Style** (Live Runner Probe, Native Harness Codex/OpenCode/AGY) |
| **Kolaborasi Agen** | Nested Sessions | Nested + Permission Control | **Agent Teams Visual Builder** & Preset Kolaboratif |
| **Status Verifikasi** | Upstream CI | Upstream CI | **TypeScript: 0 Error \| Pytest: 4/4 Passed (100%) \| Web Build: OK** |

---

## 🚀 2. Pembaruan Upstream Origin (`v0.22.0` ➔ `v0.23.0`)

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

## 📜 3. Riwayat Pembaruan Sebelumnya (`v0.21.0` ➔ `v0.22.0`)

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
   - **List View ([SettingsCustomAgentsSection.tsx](../web/src/pages/settings/SettingsCustomAgentsSection.tsx)):** Tabel padat dengan status online, ikon harness asli (`ComposerAgentIcon`), avatar agent/squad (`AgentAvatar`), serta nama agent `whitespace-nowrap shrink-0` agar tidak terpotong.
   - **3-Step Create Agent Wizard ([CreateAgentWizard.tsx](../web/src/pages/settings/CreateAgentWizard.tsx)):** Halaman penuh dengan sticky header/footer:
     1. *Choose runner*: Pencarian & daftar runner host yang dapat di-expand untuk memilih harness + indikator kesiapan.
     2. *Configure*: Avatar picker, nama bebas spasi, deskripsi, instruksi, MCP servers, dan live model picker.
     3. *Done*: Halaman konfirmasi agent siap pakai.
   - **Multica-Style Create/Edit Squad ([CreateTeamPage.tsx](../web/src/pages/settings/CreateTeamPage.tsx)):** Halaman penuh `.ui-header` + `.ui-card` + `.ui-field` + `.ui-savebar` untuk menugaskan **Leader Agent** dan **Additional Members** dari daftar single agent terdaftar (mengecualikan tim lain dan wrapper harness bawaan).
   - **Native Sub-Agents Bundle ([agentBundle.ts](../web/src/lib/agentBundle.ts)):** Pembuatan/edit Squad otomatis men-generate `tools.agents` dan folder `agents/<role>/config.yaml` + `AGENTS.md` nyata di dalam arsip `.tar.gz`.
2. **Dukungan `display_name`, `avatar`, `model`, dan `host_id` pada API Agent**
   - [schemas.py](../omnigent/server/schemas.py), [builtin_agents.py](../omnigent/server/routes/builtin_agents.py), dan [agent_config.py](../omnigent/server/agent_config.py) mengekspose `display_name`, `avatar` (dari `config.yaml` `params`), `model`, serta `host_id` ke `/v1/agents` dan `/v1/agents/{id}/config` tanpa migrasi DB.
   - Seluruh tampilan (List, Detail, Picker, dan Chat Header [AgentInfo.tsx](../web/src/components/AgentInfo.tsx)) menampilkan `display_name || name`, sedangkan `Identifier` di-generate otomatis dan disembunyikan dari form pembuatan.

### B. Minor Upgrades & UX Improvements
1. **Detail Agent & Editable Properties Rail ([AgentDetailView.tsx](../web/src/pages/settings/AgentDetailView.tsx)):**
   - Layout 2 kolom (Overview kiri + Properties rail kanan) dengan edit inline untuk **Display name**, **Avatar**, **Runner** (picker 2 tingkat Host → Harness), dan **Model** (searchable picker).
2. **Avatar Karakter Hewan & Ikon ([AgentAvatar.tsx](../web/src/components/AgentAvatar.tsx)):**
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
