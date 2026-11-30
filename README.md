# 🧭 Mattermost RTL Persian

Mattermost RTL Persian is a lightweight Mattermost webapp plugin that improves the experience of Persian and RTL users.

It adds per-user RTL support, Persian-friendly typography, Persian calendar timestamps, and relative time labels for Mattermost messages.

---

## ✨ Features

- 🇮🇷 **Persian / Farsi RTL support**
- ↔️ Automatically detects RTL messages
- 🧾 Keeps code blocks, links, mentions, reactions, and attachments readable
- 🕰️ Converts message timestamps to the **Persian calendar**
- ⏳ Adds **relative time** such as `۵ دقیقه پیش`
- 🔤 Applies a Persian-friendly font
- 🧑‍💻 Per-user toggle from the Mattermost main menu
- 🧱 Supports Mattermost messages and common editor areas, including the Mattermost 12 WYSIWYG composer
- 💬 Supports replies and quote cards from the [Best Reply](https://github.com/arxell/mattermost-plugin-best-reply) plugin
- 📋 Includes basic RTL improvements for Boards / Focalboard views

---

## 📸 Example

Instead of the default timestamp display, RTL messages can show:

```text
۵ دقیقه پیش - ۱۳:۴۵ - پنجشنبه ۲۵ اردیبهشت ۱۴۰۵
```

Persian messages are aligned right, while technical content such as code blocks stays left-to-right.

---

## 📦 Plugin Info

| Field                      | Value                    |
| -------------------------- | ------------------------ |
| Plugin name                | Mattermost RTL Persian   |
| Package name               | `mattermost-rtl-persian` |
| License                    | MIT                      |
| Minimum Mattermost version | 11.0.0                   |
| Supported release lines    | Mattermost 11 and 12     |

---

## 🚀 Installation

### 1. Build the plugin

Building requires Node.js `20.19+` or `22.12+` (releases are built with Node.js 26).

Clone the repository:

```bash
git clone https://github.com/amir-zouerami/mattermost-rtl-persian.git
cd mattermost-rtl-persian
```

Install dependencies:

```bash
npm install
```

Build and package the plugin:

```bash
npm run pack
```

This creates:

```text
dist/mattermost-rtl-persian.tar.gz
```

---

### 2. Upload to Mattermost

1. Go to **System Console**
2. Open **Plugin Management**
3. Upload `dist/mattermost-rtl-persian.tar.gz`
4. Enable the plugin

---

## 🧑‍🔧 Usage

After installing and enabling the plugin:

1. Open Mattermost
2. Open the main menu
3. Click **Toggle Persian RTL**
4. RTL support will be enabled or disabled for your user account

The setting is saved per user in browser local storage.

---

## 🛠️ Development

### Build

```bash
npm run build
```

### Watch mode

```bash
npm run dev
```

### Package for Mattermost

```bash
npm run pack
```

---

## 📁 Project Structure

```text
.
├── plugin.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── webapp
    └── src
        ├── index.ts
        ├── styles.css
        └── fonts
            └── Vazirmatn-Variable.woff2
```

---

## 🧩 How It Works

The plugin runs in the Mattermost webapp and performs several UI enhancements:

### 🔍 RTL detection

Messages are scanned for RTL characters. If a message contains Persian, Arabic, Hebrew, or related RTL Unicode ranges, the plugin marks the post as RTL.

### 🧭 Direction handling

RTL messages are displayed with:

```css
direction: rtl;
text-align: right;
```

Neutral messages, such as emoji-only messages, are also handled carefully.

### 💬 Best Reply support

If the [Best Reply](https://github.com/arxell/mattermost-plugin-best-reply) plugin is installed, its replies get the same treatment as normal messages:

- The Persian font applies to the reply text, the quoted card and the quote preview above the composer.
- A post's direction follows the reply text, not the quoted message.
- The quoted text picks its own direction, so a Persian reply can sit under an English quote.
- In right-to-left quotes, `@mentions`, `~channels` and `#hashtags` are wrapped in invisible Unicode isolate characters so the symbol stays in front of the name. Copying text from a quote card copies those characters too.

Best Reply is optional.

### ✍️ Composer

With the Mattermost 12 WYSIWYG editor, each paragraph picks its own direction. The editor is controlled by a Mattermost feature flag.

### 🧑‍💻 Code-safe formatting

The plugin avoids breaking technical content. Code blocks, inline code, attachments, images, call threads, and reactions remain left-to-right where needed.

### 🗓️ Persian calendar timestamps

Timestamps of messages containing Persian or other RTL text are converted to the Persian calendar via the browser `Intl` API.

Other messages keep the clock time and gain a relative label, for example `5 minutes ago - 13:45`. Where Mattermost already shows a relative time, such as in threads, only one label is shown.

Follow-up messages grouped under the same author keep Mattermost's own timestamp.

### ⏳ Relative time

Timestamps also include relative time using `Intl.RelativeTimeFormat`, for example:

```text
اکنون
۲ دقیقه پیش
دیروز
۳ هفته پیش
```

Relative time is refreshed automatically while the plugin is enabled.

---

## ⚙️ Configuration

No server-side configuration is required.

The plugin currently stores the enabled/disabled state in browser local storage using a per-user key.

---

## 🧪 Browser Support

This plugin relies on modern browser APIs:

- `Intl.DateTimeFormat`
- `Intl.RelativeTimeFormat`
- `MutationObserver`
- Unicode property escapes in regular expressions

Use a modern browser for the best experience.

---

## 🧹 Uninstalling

To remove the plugin:

1. Disable it from **System Console → Plugin Management**
2. Remove the plugin from Mattermost
3. Optionally clear browser local storage if you want to remove saved user preferences

---

## 🤝 Contributing

Contributions are welcome.

You can help by:

- 🐛 Reporting bugs
- 💡 Suggesting improvements
- 🌍 Improving Persian / RTL behavior
- 🧪 Testing with different Mattermost versions
- 📖 Improving documentation

---

## 📄 License

This project is licensed under the MIT License.
