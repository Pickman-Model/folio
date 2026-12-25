// Fork bootstrap: language, flat reading view, then the original app (js/main.js) starts on its own.
// Loaded before main.js so READ_PITCH and UI labels are ready when the first modules evaluate.

import { applyPitchFromPref } from './flat-view.js';
import { bootI18n } from './i18n-zh.js';

applyPitchFromPref();
bootI18n();
