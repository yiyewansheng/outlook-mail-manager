/**
 * Nucleo-inspired Monochrome Frosted Glass Icon System
 * Two-layer construction: solid deep-charcoal anchor + frosted translucent silver-glass layer
 * with crisp top-left specular highlight edge.
 */
(function () {
    'use strict';

    const GLASS_DEFS = `
        <svg id="nucleoGlassDefs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;" aria-hidden="true">
            <defs>
                <linearGradient id="ng-dark" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#2c3038"/>
                    <stop offset="100%" stop-color="#111317"/>
                </linearGradient>
                <linearGradient id="ng-dark-soft" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#3c424d"/>
                    <stop offset="100%" stop-color="#181b21"/>
                </linearGradient>
                <linearGradient id="ng-glass" x1="12%" y1="6%" x2="88%" y2="94%">
                    <stop offset="0%" stop-color="#f3f5f8" stop-opacity="0.92"/>
                    <stop offset="48%" stop-color="#cfd5df" stop-opacity="0.72"/>
                    <stop offset="100%" stop-color="#9aa3b2" stop-opacity="0.58"/>
                </linearGradient>
                <linearGradient id="ng-glass-bright" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/>
                    <stop offset="55%" stop-color="#dce1ea" stop-opacity="0.76"/>
                    <stop offset="100%" stop-color="#aab3c2" stop-opacity="0.62"/>
                </linearGradient>
                <linearGradient id="ng-rim" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
                    <stop offset="100%" stop-color="#9ca4b3" stop-opacity="0.35"/>
                </linearGradient>
                <filter id="ng-shadow" x="-15%" y="-15%" width="130%" height="135%">
                    <feDropShadow dx="0" dy="1.2" stdDeviation="1.1" flood-color="#111317" flood-opacity="0.16"/>
                </filter>
            </defs>
        </svg>
    `;

    const GLASS_ICONS = {
        // Row 2 Col 7 — Envelope (dark solid body + frosted glass top flap)
        mail: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="2.5" y="5.5" width="19" height="13.5" rx="3.4" fill="url(#ng-dark)"/>
            <path d="M4.2 6.8L10.7 12.1C11.46 12.72 12.54 12.72 13.3 12.1L19.8 6.8C19.35 5.98 18.48 5.5 17.5 5.5H6.5C5.52 5.5 4.65 5.98 4.2 6.8Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.75"/>
            <rect x="2.5" y="5.5" width="19" height="13.5" rx="3.4" stroke="url(#ng-rim)" stroke-width="0.6" opacity="0.65"/>
        </svg>`,

        // Row 2 Col 8 — Open Mail / Mailbox
        mailbox: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="5" y="3.5" width="14" height="11" rx="2.4" fill="url(#ng-dark)"/>
            <path d="M2.5 10.6C2.5 9.7 3.35 9.1 4.18 9.45L11.2 12.45C11.71 12.67 12.29 12.67 12.8 12.45L19.82 9.45C20.65 9.1 21.5 9.7 21.5 10.6V17.4C21.5 19.1 20.1 20.5 18.4 20.5H5.6C3.9 20.5 2.5 19.1 2.5 17.4V10.6Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <path d="M8.5 7.2H15.5" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/>
        </svg>`,

        // Row 1 Col 1 — Sliders / Settings
        sliders: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="5.2" y="3.5" width="2.1" height="17" rx="1.05" fill="url(#ng-dark)"/>
            <rect x="10.95" y="3.5" width="2.1" height="17" rx="1.05" fill="url(#ng-dark)"/>
            <rect x="16.7" y="3.5" width="2.1" height="17" rx="1.05" fill="url(#ng-dark)"/>
            <circle cx="6.25" cy="9.2" r="2.7" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <circle cx="12" cy="15" r="2.7" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <circle cx="17.75" cy="8.4" r="2.7" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
        </svg>`,

        // Row 3 Col 2 — Folder
        folder: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3.5 6.8C3.5 5.42 4.62 4.3 6 4.3H9.3C10.02 4.3 10.7 4.62 11.16 5.18L12.3 6.55H18.5C19.88 6.55 21 7.67 21 9.05V16.2C21 17.58 19.88 18.7 18.5 18.7H6C4.62 18.7 3.5 17.58 3.5 16.2V6.8Z" fill="url(#ng-dark)"/>
            <rect x="2.5" y="9" width="19" height="11" rx="3.2" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
        </svg>`,

        // Bolt / Temp Mail
        bolt: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M13.6 2.8L5.2 13.1H11.4L10.2 21.2L18.8 10.9H12.6L13.6 2.8Z" fill="url(#ng-dark)"/>
            <path d="M12.6 5.2L6.8 12.6H12.1L11.2 18.6L17.4 11.2H12L12.6 5.2Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.75" opacity="0.88" transform="translate(1.4, 0.8)"/>
        </svg>`,

        // Document / Email Detail
        document: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="6.5" y="2.8" width="12.5" height="16.4" rx="2.8" fill="url(#ng-dark)"/>
            <rect x="4.5" y="5" width="13.2" height="16.4" rx="3" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <rect x="7.4" y="9.4" width="7.4" height="1.6" rx="0.8" fill="url(#ng-dark)" opacity="0.72"/>
            <rect x="7.4" y="12.8" width="7.4" height="1.6" rx="0.8" fill="url(#ng-dark)" opacity="0.52"/>
            <rect x="7.4" y="16.2" width="4.8" height="1.6" rx="0.8" fill="url(#ng-dark)" opacity="0.4"/>
        </svg>`,

        // Row 2 Col 1 — Refresh / Sync Ring
        refresh: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.2" stroke="url(#ng-dark)" stroke-width="2.1" stroke-dasharray="4.2 3.2" stroke-linecap="round"/>
            <circle cx="12" cy="12" r="6.2" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <path d="M14.8 9.2C14.1 8.45 13.1 8 12 8C9.8 8 8 9.8 8 12C8 14.2 9.8 16 12 16C13.85 16 15.4 14.72 15.86 13" stroke="url(#ng-dark)" stroke-width="1.7" stroke-linecap="round"/>
            <path d="M15.2 6.9V9.6H12.5" stroke="url(#ng-dark)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,

        // Key / OAuth Authorize
        key: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M11.6 12.4L19.4 4.6M19.4 4.6L21.2 6.4M16.6 7.4L18.4 9.2" stroke="url(#ng-dark)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="8.4" cy="15.6" r="5" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.9" filter="url(#ng-shadow)"/>
            <circle cx="8.4" cy="15.6" r="1.8" fill="url(#ng-dark)"/>
        </svg>`,

        // Bots / Multi-Instance Agent Orchestration
        bots: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3.2V6.2" stroke="url(#ng-dark)" stroke-width="2" stroke-linecap="round"/>
            <circle cx="12" cy="3" r="1.4" fill="url(#ng-dark)"/>
            <rect x="4" y="6.2" width="16" height="13.2" rx="4" fill="url(#ng-dark)"/>
            <rect x="5.2" y="7.4" width="13.6" height="10.8" rx="3" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <circle cx="9.2" cy="12" r="1.45" fill="url(#ng-dark)"/>
            <circle cx="14.8" cy="12" r="1.45" fill="url(#ng-dark)"/>
            <path d="M9.4 15.2H14.6" stroke="url(#ng-dark)" stroke-width="1.5" stroke-linecap="round"/>
        </svg>`,

        // Plus / Add
        plus: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="5" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <path d="M12 7.8V16.2M7.8 12H16.2" stroke="url(#ng-dark)" stroke-width="2.3" stroke-linecap="round"/>
        </svg>`,

        // Plus (inverted for dark primary button)
        'plus-light': `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="5" fill="#ffffff" fill-opacity="0.16" stroke="#ffffff" stroke-opacity="0.32" stroke-width="0.8"/>
            <path d="M12 7.8V16.2M7.8 12H16.2" stroke="#b4ff39" stroke-width="2.3" stroke-linecap="round"/>
        </svg>`,

        // Logout / Exit
        logout: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3.5" y="4" width="10.5" height="16" rx="3" fill="url(#ng-dark)"/>
            <path d="M11 8.5H16.2V6.4C16.2 5.7 17.05 5.35 17.55 5.85L21.1 9.4C22.1 10.4 22.1 12 21.1 13L17.55 16.55C17.05 17.05 16.2 16.7 16.2 16V13.9H11C10.1 13.9 9.4 13.2 9.4 12.3V10.1C9.4 9.2 10.1 8.5 11 8.5Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
        </svg>`,

        // More Vertical / Horizontal
        'more-v': `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="5.6" r="2.2" fill="url(#ng-dark)"/>
            <circle cx="12" cy="12" r="2.6" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <circle cx="12" cy="18.4" r="2.2" fill="url(#ng-dark)"/>
        </svg>`,

        'more-h': `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="5.6" cy="12" r="2.2" fill="url(#ng-dark)"/>
            <circle cx="12" cy="12" r="2.6" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <circle cx="18.4" cy="12" r="2.2" fill="url(#ng-dark)"/>
        </svg>`,

        // GitHub Glass Mark
        github: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <path d="M12 5.8C8.58 5.8 5.8 8.58 5.8 12C5.8 14.74 7.57 17.06 10.04 17.88C10.35 17.94 10.46 17.75 10.46 17.58V16.45C8.73 16.82 8.37 15.72 8.37 15.72C8.09 15.01 7.68 14.82 7.68 14.82C7.12 14.43 7.72 14.44 7.72 14.44C8.34 14.48 8.67 15.08 8.67 15.08C9.22 16.03 10.12 15.76 10.48 15.6C10.54 15.2 10.7 14.92 10.87 14.77C9.49 14.61 8.04 14.08 8.04 11.7C8.04 11.02 8.28 10.46 8.68 10.03C8.62 9.87 8.4 9.23 8.74 8.37C8.74 8.37 9.27 8.2 10.46 9.01C10.96 8.87 11.49 8.8 12.02 8.8C12.55 8.8 13.08 8.87 13.58 9.01C14.77 8.2 15.3 8.37 15.3 8.37C15.64 9.23 15.42 9.87 15.36 10.03C15.76 10.46 16 11.02 16 11.7C16 14.09 14.54 14.61 13.16 14.77C13.38 14.96 13.58 15.33 13.58 15.9V17.58C13.58 17.75 13.69 17.95 14 17.88C16.46 17.06 18.23 14.74 18.23 12C18.23 8.58 15.45 5.8 12.03 5.8H12Z" fill="url(#ng-dark)"/>
        </svg>`,

        // Chevrons (Collapse / Expand)
        'chevron-left': `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="5" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85"/>
            <path d="M13.8 8.2L9.8 12L13.8 15.8" stroke="url(#ng-dark)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,

        'chevron-right': `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="5" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85"/>
            <path d="M10.2 8.2L14.2 12L10.2 15.8" stroke="url(#ng-dark)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,

        // Check Circle / Batch Select (Row 2 Col 2)
        'check-box': `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.4" stroke="url(#ng-dark)" stroke-width="1.9" stroke-dasharray="3.8 2.8" stroke-linecap="round"/>
            <circle cx="12" cy="12" r="6.6" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85"/>
            <path d="M9.1 12.2L11.1 14.2L15.1 9.9" stroke="url(#ng-dark)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,

        // Tag
        tag: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12.2 3.5H18.5C19.6 3.5 20.5 4.4 20.5 5.5V11.8L11.8 20.5L3.5 12.2L12.2 3.5Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <circle cx="16.2" cy="7.8" r="2" fill="url(#ng-dark)"/>
        </svg>`,

        // Layers / Minimal Toggle
        layers: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="14.2" width="16" height="5" rx="2" fill="url(#ng-dark)"/>
            <rect x="4" y="9.4" width="16" height="5" rx="2" fill="url(#ng-glass)" stroke="url(#ng-rim)" stroke-width="0.75"/>
            <rect x="4" y="4.6" width="16" height="5" rx="2" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
        </svg>`,

        // Warning / Junk
        warning: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M10.4 4.3C11.1 3.1 12.9 3.1 13.6 4.3L20.8 16.9C21.5 18.1 20.6 19.6 19.2 19.6H4.8C3.4 19.6 2.5 18.1 3.2 16.9L10.4 4.3Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <rect x="11.1" y="8.8" width="1.8" height="5.2" rx="0.9" fill="url(#ng-dark)"/>
            <circle cx="12" cy="16.4" r="1.15" fill="url(#ng-dark)"/>
        </svg>`,

        // Trash / Delete
        trash: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4.5 6.8H19.5M9.5 4.2H14.5" stroke="url(#ng-dark)" stroke-width="2.1" stroke-linecap="round"/>
            <rect x="6" y="7.8" width="12" height="12.6" rx="3" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <path d="M10 11.4V16.8M14 11.4V16.8" stroke="url(#ng-dark)" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>
        </svg>`,

        // Shield / Trust
        shield: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3L19.5 6.2V11.6C19.5 16.2 16.3 19.8 12 21.2C7.7 19.8 4.5 16.2 4.5 11.6V6.2L12 3Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <path d="M9.2 12L11.1 13.9L15 9.8" stroke="url(#ng-dark)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,

        // Eye / Remote Images (Row 3 Col 6)
        eye: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M2.5 12C4.6 8.1 8 6.2 12 6.2C16 6.2 19.4 8.1 21.5 12C19.4 15.9 16 17.8 12 17.8C8 17.8 4.6 15.9 2.5 12Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
            <circle cx="12" cy="12" r="3.1" fill="url(#ng-dark)"/>
            <circle cx="13" cy="11" r="0.9" fill="#ffffff" opacity="0.85"/>
        </svg>`,

        // Inbox Tray
        inbox: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="4.5" width="16" height="10" rx="2.8" fill="url(#ng-dark)"/>
            <path d="M3 12.2H8.4L9.8 14.4H14.2L15.6 12.2H21V17.2C21 18.8 19.7 20 18.2 20H5.8C4.3 20 3 18.8 3 17.2V12.2Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85" filter="url(#ng-shadow)"/>
        </svg>`,

        // Fullscreen
        fullscreen: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="5" y="5" width="14" height="14" rx="3.4" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85"/>
            <path d="M14.5 4.5H19.5V9.5M9.5 19.5H4.5V14.5" stroke="url(#ng-dark)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,

        // Back Arrow
        back: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85"/>
            <path d="M15.5 12H8.5M11.8 8.6L8.4 12L11.8 15.4" stroke="url(#ng-dark)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,

        // Edit Pencil
        edit: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4.5 19.5L8.6 18.5L18.4 8.7L15.3 5.6L5.5 15.4L4.5 19.5Z" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.85"/>
            <path d="M14.8 6.1L17.9 9.2L19.6 7.5C20.2 6.9 20.2 5.9 19.6 5.3L18.7 4.4C18.1 3.8 17.1 3.8 16.5 4.4L14.8 6.1Z" fill="url(#ng-dark)"/>
        </svg>`,

        // Menu
        menu: `<svg class="ng-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3.5" y="5.5" width="17" height="3.2" rx="1.6" fill="url(#ng-dark)"/>
            <rect x="3.5" y="10.4" width="17" height="3.2" rx="1.6" fill="url(#ng-glass-bright)" stroke="url(#ng-rim)" stroke-width="0.8"/>
            <rect x="3.5" y="15.3" width="17" height="3.2" rx="1.6" fill="url(#ng-dark)"/>
        </svg>`,
    };

    const EMOJI_TO_ICON = {
        '📁': 'folder',
        '📂': 'folder',
        '📬': 'mailbox',
        '📭': 'mailbox',
        '📮': 'mailbox',
        '📧': 'mail',
        '✉️': 'mail',
        '📨': 'mail',
        '📥': 'inbox',
        '📄': 'document',
        '📝': 'document',
        '⚡': 'bolt',
        '⚠️': 'warning',
        '⚠': 'warning',
        '🗑️': 'trash',
        '🗑': 'trash',
        '✏️': 'edit',
        '✏': 'edit',
        '🔄': 'refresh',
        '🔑': 'key',
        '🏷️': 'tag',
        '🏷': 'tag',
        '⚙️': 'sliders',
        '⚙': 'sliders',
    };

    window.getNucleoGlassIcon = function (name) {
        return GLASS_ICONS[name] || GLASS_ICONS.document;
    };

    function ensureDefs() {
        if (!document.getElementById('nucleoGlassDefs') && document.body) {
            document.body.insertAdjacentHTML('afterbegin', GLASS_DEFS);
        }
    }

    function upgradeElementIcons(root) {
        if (!root || root.nodeType !== 1) return;

        // 1. Replace empty-state-icon emojis with large crisp glass icons
        const emptyIcons = root.matches && root.matches('.empty-state-icon')
            ? [root]
            : Array.from(root.querySelectorAll('.empty-state-icon'));

        for (const el of emptyIcons) {
            if (el.dataset.glassUpgraded === '1') continue;
            const raw = (el.textContent || '').trim();
            const iconKey = EMOJI_TO_ICON[raw];
            if (iconKey) {
                el.innerHTML = GLASS_ICONS[iconKey];
                el.dataset.glassUpgraded = '1';
            }
        }

        // 2. Replace group-name trailing ⚡ with inline glass bolt
        const groupNames = root.matches && root.matches('.group-name')
            ? [root]
            : Array.from(root.querySelectorAll('.group-name'));
        for (const el of groupNames) {
            if (el.dataset.glassUpgraded === '1') continue;
            if (el.textContent && el.textContent.includes('⚡')) {
                const cleanText = el.textContent.replace(/\s*⚡\s*/g, '').trim();
                el.textContent = cleanText + ' ';
                const span = document.createElement('span');
                span.className = 'ng-inline-icon';
                span.innerHTML = GLASS_ICONS.bolt;
                el.appendChild(span);
                el.dataset.glassUpgraded = '1';
            }
        }

        // 3. Replace group action button emojis (✏️, 🗑️)
        const groupActionBtns = root.matches && root.matches('.group-action-btn')
            ? [root]
            : Array.from(root.querySelectorAll('.group-action-btn'));
        for (const btn of groupActionBtns) {
            if (btn.dataset.glassUpgraded === '1') continue;
            const raw = (btn.textContent || '').trim();
            const iconKey = EMOJI_TO_ICON[raw];
            if (iconKey) {
                btn.innerHTML = GLASS_ICONS[iconKey];
                btn.dataset.glassUpgraded = '1';
            }
        }

        // 4. Replace empty-state refresh button icons
        const refreshBtns = root.matches && root.matches('.empty-state-refresh-btn')
            ? [root]
            : Array.from(root.querySelectorAll('.empty-state-refresh-btn'));
        for (const btn of refreshBtns) {
            if (btn.dataset.glassUpgraded === '1') continue;
            const svg = btn.querySelector('svg');
            if (svg && !svg.classList.contains('ng-icon')) {
                svg.outerHTML = GLASS_ICONS.refresh;
                btn.dataset.glassUpgraded = '1';
            }
        }

        // 5. Hydrate any [data-glass-icon="..."] placeholders
        const slots = root.matches && root.matches('[data-glass-icon]')
            ? [root]
            : Array.from(root.querySelectorAll('[data-glass-icon]'));
        for (const slot of slots) {
            if (slot.dataset.glassHydrated === '1') continue;
            const key = slot.getAttribute('data-glass-icon');
            if (key && GLASS_ICONS[key]) {
                slot.innerHTML = GLASS_ICONS[key];
                slot.dataset.glassHydrated = '1';
            }
        }
    }

    function initGlassIcons() {
        ensureDefs();
        upgradeElementIcons(document.body);

        const observer = new MutationObserver(function (mutations) {
            for (const m of mutations) {
                for (const node of m.addedNodes) {
                    if (node.nodeType === 1) {
                        upgradeElementIcons(node);
                    }
                }
                if (m.type === 'characterData' && m.target && m.target.parentElement) {
                    upgradeElementIcons(m.target.parentElement);
                }
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGlassIcons);
    } else {
        initGlassIcons();
    }
})();
