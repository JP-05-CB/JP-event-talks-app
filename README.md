# BigQuery Release Radar 📡

BigQuery Release Radar is a responsive, real-time release notes aggregation dashboard built with a **Python Flask** backend and a **Vanilla HTML5, CSS3, and JavaScript** frontend. 

It fetches the official Google Cloud BigQuery Atom feed, parses it down into individual, category-coded release notes (features, fixes, changes, deprecations), and enables developers to copy updates to their clipboard, export them to CSV, or compose and publish stylized tweets to X / Twitter.

---

## 🌟 Key Features

*   **Real-time Atom Feed Sync**: Fetches live data from the official Google Cloud BigQuery RSS feed.
*   **Granular Update Splitting**: Splits multi-topic daily release entries into clean, individual cards by parsing `<h3>` tags.
*   **Dual-mode Caching**: Implements a 10-minute in-memory cache to prevent server throttling, with forced sync bypass.
*   **Dual-Theme Support**: A beautiful toggle that swaps the visual layout from a glowing slate-navy Dark Mode to a soft-contrast Light Mode using CSS custom properties.
*   **Interactive Tweeting Modal**: 
    *   Pre-drafts a tweet containing the release headline.
    *   Live progress ring showing character count limits (correctly budgeting 23 characters for link shorteners).
    *   Real-time dark-mode X post card preview.
*   **Export utilities**:
    *   *Copy to Clipboard* button on each card for quick sharing.
    *   *Export to CSV* button to download filtered release notes as a spreadsheets-ready format.

---

## 🛠️ Tech Stack

*   **Backend**: Python, Flask, urllib (standard library), xml.etree.ElementTree (standard library)
*   **Frontend**: Plain HTML5, Vanilla CSS3 (Custom Variables, Flexbox/Grid, Keyframe Animations), Vanilla ES6 JavaScript
*   **Dependencies**: Only `Flask` and `requests` (defined in `requirements.txt`)

---

## 📁 Directory Layout

```text
JP-event-talks-app/
├── app.py                # Flask server, Atom XML parser, and in-memory cache
├── requirements.txt      # Dependency list
├── .gitignore            # Git exclusion rules
├── templates/
│   └── index.html        # Main dashboard page layout and tweet composer
└── static/
    ├── css/
    │   └── style.css     # CSS root variables, animations, and theme styles
    └── js/
        └── app.js        # JavaScript engine (fetch, render, search, CSV, themes)
```

---

## 🚀 Getting Started

### Prerequisites
Make sure you have **Python 3.8+** and **Git** installed on your system.

### 1. Clone & Navigate
```bash
git clone https://github.com/JP-05-CB/JP-event-talks-app.git
cd JP-event-talks-app
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Run the Server
```bash
python app.py
```
By default, the application will boot up at **http://127.0.0.1:5000/**.

---

## 📝 Customization and Extending

### Adding a new category color
To add styling for a custom category type, edit `static/css/style.css`:
1. Define the colors under the `:root` and `body.light-theme` sections:
    ```css
    --color-newtype: #ec4899;
    --color-newtype-bg: rgba(236, 72, 153, 0.08);
    ```
2. Add a left-border mapping for the card:
    ```css
    .update-card.type-newtype::before { background-color: var(--color-newtype); }
    ```
3. Map badge coloring rules:
    ```css
    .type-newtype .type-badge {
        background-color: var(--color-newtype-bg);
        color: var(--color-newtype);
    }
    ```

### Modifying Caching Durations
You can alter the caching TTL by modifying the `CACHE_DURATION` variable in `app.py` (value is in seconds):
```python
CACHE_DURATION = 600  # Default is 10 minutes
```
