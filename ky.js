
    /**
     * Kyrios Helper Functions
     * Place this in a Custom HTML tag that fires on All Pages (early)
     * This creates the window.__kyriosHelper object with utility functions
     */

    (function () {
        'use strict';

        // Prevent multiple initializations
        if (window.__kyriosHelper) {
            return;
        }

        /**
         * Generate a unique ID using crypto API (fallback to random)
         * @returns {string} Unique identifier
         */
        function createUniqueId() {
            if (window.crypto && window.crypto.randomUUID) {
                return window.crypto.randomUUID();
            }

            // Fallback: timestamp + random
            return 'kyrios_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        /**
         * Create a cookie with optional expiration
         * @param {string} name - Cookie name
         * @param {string} value - Cookie value
         * @param {number} days - Days until expiration (optional)
         * @returns {boolean} Whether cookie was set with domain
         */
        function createCookie(name, value, days) {
            try {
                value = encodeURIComponent(value);
                var expires;
                if (days) {
                    var date = new Date();
                    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
                    expires = "; expires=" + date.toGMTString();
                } else {
                    expires = "";
                }

                // We prefer to set the cookie at the base domain, but the base domain can be the first 2 or 3 parts of the hostname.
                // It is also possible that some browsers don't support setting the domain

                var validCookie = false;
                var counter = 2;

                var hostnameParts = location.hostname.split(".");
                while (!validCookie && counter <= 3) {
                    // We try and obtain the last parts of the hostname. For example, if we have example.co.uk, we first pick co.uk.
                    // Then we try and set the cookie, if this fails, we try example.co.uk (increment of one).
                    // If this fails, we assume no domain can be set

                    var hostnameSelection = hostnameParts.slice(-counter);
                    var domain = hostnameSelection.join(".");

                    // Try and set the domain
                    document.cookie = name + "=" + value + ";" + expires + "; path=/; sameSite=Lax;secure; domain=" + domain;
                    // Then try and read the cookie
                    var newCookieValue = readCookie(name);

                    // If the value is equal to the new value, the cookie was valid
                    if (newCookieValue !== null && newCookieValue === decodeURIComponent(value)) {
                        validCookie = true;
                    } else {
                        // If not, we will increment the counter
                        counter++;
                    }
                }

                if (!validCookie) {
                    // If the validCookie is still false, we set it without domain
                    document.cookie = name + "=" + value + expires + "; path=/;secure;sameSite=Lax;";
                }
                // We return whether the cookie was set with domain or not
                return validCookie;
            } catch (e) {
                handleError(e, "createCookie");
            }
        }

        /**
         * Read a cookie by name
         * @param {string} name - Cookie name
         * @returns {string|null} Cookie value or null
         */
        function readCookie(name) {
            try {
                var nameEQ = name + "=";
                var ca = document.cookie.split(';');
                for (var i = 0; i < ca.length; i++) {
                    var c = ca[i];
                    while (c.charAt(0) == ' ')
                        c = c.substring(1, c.length);
                    if (c.indexOf(nameEQ) == 0)
                        return decodeURIComponent(c.substring(nameEQ.length, c.length));
                }
                return null;
            } catch (e) {
                handleError(e, "readCookie");
            }
        }

        /**
         * Handle errors (placeholder for custom error handling)
         * @param {Error} e - Error object
         * @param {string} functionName - Name of the function where error occurred
         */
        function handleError(e, functionName) {
            // Custom error handling can be added here
            if (window.location.search.indexOf('gtm_debug') > -1) {
                console.error('[Kyrios Helper] Error in ' + functionName + ':', e);
            }
        }

        /**
         * Get or create session ID (stored in cookie with 30-minute timeout)
         * @returns {string} Session identifier
         */
        function getSessionId() {
            try {
                var currentSessionId = readCookie("_kyrios_sid");
                if (!currentSessionId) {
                    currentSessionId = createUniqueId();
                }
                // Reset timeout to 30 minutes (1/24/2 = 0.5/24 = 1/48 days)
                createCookie("_kyrios_sid", currentSessionId, (1 / 24 / 2));

                return currentSessionId;
            } catch (e) {
                handleError(e, "getSessionId");
                return 'session_' + Date.now();
            }
        }

        /**
         * Get or create user ID (stored in cookie with 2-year timeout)
         * @returns {string} User identifier
         */
        function getUserId() {
            try {
                var currentUserId = readCookie("_kyrios_uid");
                if (!currentUserId) {
                    currentUserId = createUniqueId();
                }
                // Reset timeout to 2 years (390 days)
                createCookie("_kyrios_uid", currentUserId, 390);

                return currentUserId;
            } catch (e) {
                handleError(e, "getUserId");
                return 'user_' + Date.now();
            }
        }

        /**
         * Get ISO 8601 timestamp with timezone
         * @returns {string} ISO 8601 formatted timestamp
         */
        function getTimestampISO8601() {
            var date = new Date();
            var tzo = -date.getTimezoneOffset();
            var dif = tzo >= 0 ? '+' : '-';

            var pad = function (num) {
                return (num < 10 ? '0' : '') + num;
            };

            return date.getFullYear() +
                '-' + pad(date.getMonth() + 1) +
                '-' + pad(date.getDate()) +
                'T' + pad(date.getHours()) +
                ':' + pad(date.getMinutes()) +
                ':' + pad(date.getSeconds()) +
                dif + pad(Math.floor(Math.abs(tzo) / 60)) +
                ':' + pad(Math.abs(tzo) % 60);
        }

        /**
         * Get Unix timestamp in milliseconds
         * @returns {number} Timestamp in milliseconds
         */
        function getTimestamp() {
            return Date.now();
        }

        /**
         * Store event ID per unique event to prevent duplicates
         * @param {string} uniqueEventId - Unique identifier for the event
         * @returns {string} Event ID
         */
        function getEventId(uniqueEventId) {
            var storageKey = '__kyrios_event_' + uniqueEventId;

            if (!window[storageKey]) {
                window[storageKey] = createUniqueId();
            }

            return window[storageKey];
        }

        // Expose the helper object
        window.__kyriosHelper = {
            createUniqueId: createUniqueId,
            createCookie: createCookie,
            readCookie: readCookie,
            getSessionId: getSessionId,
            getUserId: getUserId,
            getTimestampISO8601: getTimestampISO8601,
            getTimestamp: getTimestamp,
            getEventId: getEventId,
            version: '1.1.0'
        };

        // Log initialization in debug mode
        if (window.location.search.indexOf('gtm_debug') > -1) {
            console.log('[Kyrios Helper] Initialized v' + window.__kyriosHelper.version);
        }

    })();
