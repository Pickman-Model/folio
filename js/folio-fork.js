// Fork bootstrap: language, reading extras, then the original app (js/main.js) starts on its own.
// Loaded before main.js so prototype wraps and UI labels are ready when the first modules evaluate.

import { applyPitchFromPref } from './flat-view.js';
import { bootI18n } from './i18n-zh.js';
import { bootZhReading } from './zh-reading.js';
import { bootPageLayout } from './page-layout.js';
import { bootPdfEnhance } from './pdf-enhance.js';
import { bootForkKeys } from './fork-keys.js';
import { bootStickyNotes } from './sticky-notes.js';
import { bootMdExport } from './md-export.js';
import { bootCloudSync } from './cloud-sync.js';

applyPitchFromPref();
bootI18n();
bootZhReading();
bootPageLayout();
bootPdfEnhance();
bootForkKeys();
bootStickyNotes();
bootMdExport();
bootCloudSync();
