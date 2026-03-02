# 📁 config/

This folder contains configuration files and settings for the web-based analytics system.

---

## 🎯 Purpose

- Centralize application-wide configuration settings.
- Store environment-specific variables (e.g., database credentials, API keys).
- Manage settings that affect the behavior of the application.
- Facilitate easy updates and maintenance without modifying core code.

---

## 📂 Typical Contents

from ChatGPT
config/
├── database.php ← Database connection settings and setup
├── app.php ← General application configurations (base URL, debug mode)
├── mail.php ← Email server configurations (SMTP settings)
└── constants.php ← Global constants and settings used throughout the app