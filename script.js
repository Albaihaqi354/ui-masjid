/**
 * Digital Signage Musholla - Logic Controller
 */

const CONFIG = {
    timezone: 'Asia/Jakarta',
    locale: 'id-ID',
    hijriMonths: [
        "Muharram", "Safar", "Rabi'ul Awwal", "Rabi'ul Akhir",
        "Jumadil Awwal", "Jumadil Akhir", "Rajab", "Sya'ban",
        "Ramadhan", "Syawal", "Dzulqa'dah", "Dzulhijjah"
    ],
    prayerTimes: {
        'Subuh': '04:34',
        'Terbit': '05:51',
        'Dzuhur': '11:51',
        'Ashar': '15:13',
        'Maghrib': '17:47',
        'Isya': '18:59'
    }
};

class DigitalSignage {
    constructor() {
        this.elements = {
            clock: document.getElementById('clock'),
            masehiDate: document.getElementById('date-masehi'),
            hijriDate: document.getElementById('date-hijri'),
            nextName: document.getElementById('next-name'),
            nextTime: document.getElementById('next-time'),
            countdown: document.getElementById('countdown'),
            prayerItems: document.querySelectorAll('.prayer-item')
        };

        this.init();
    }

    init() {
        this.update();
        setInterval(() => this.update(), 1000);
    }

    update() {
        const now = new Date();
        this.updateClock(now);
        this.updateDates(now);
        this.updatePrayerLogic(now);
    }

    /**
     * Update Clock display in WIB
     */
    updateClock(now) {
        const timeFormatter = new Intl.DateTimeFormat(CONFIG.locale, {
            timeZone: CONFIG.timezone,
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
        this.elements.clock.textContent = timeFormatter.format(now);
    }

    /**
     * Update Masehi and Hijri dates
     */
    updateDates(now) {
        // Masehi
        const masehiFormatter = new Intl.DateTimeFormat(CONFIG.locale, {
            timeZone: CONFIG.timezone,
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
        this.elements.masehiDate.textContent = masehiFormatter.format(now);

        // Hijri
        try {
            const hijriFormatter = new Intl.DateTimeFormat('id-ID-u-ca-islamic-nu-latn', {
                timeZone: CONFIG.timezone,
                day: 'numeric',
                month: 'numeric',
                year: 'numeric'
            });
            
            const hParts = hijriFormatter.formatToParts(now);
            const hDay = hParts.find(p => p.type === 'day').value;
            const hMonth = parseInt(hParts.find(p => p.type === 'month').value);
            const hYear = hParts.find(p => p.type === 'year').value;
            
            // Check if it's falling back to Gregorian
            if (hMonth === now.getMonth() + 1 && hYear == now.getFullYear()) {
                throw new Error("Gregorian Fallback");
            }

            this.elements.hijriDate.textContent = `${hDay} ${CONFIG.hijriMonths[hMonth - 1]} ${hYear} H`;
        } catch (e) {
            // Static fallback for May 2026
            this.elements.hijriDate.textContent = "28 Dzulqa'dah 1447 H";
        }
    }

    /**
     * Update Next Prayer countdown and current highlight
     */
    updatePrayerLogic(now) {
        const wibParts = new Intl.DateTimeFormat(CONFIG.locale, {
            timeZone: CONFIG.timezone,
            hour: 'numeric', minute: 'numeric', second: 'numeric',
            hour12: false
        }).formatToParts(now);

        const h = parseInt(wibParts.find(p => p.type === 'hour').value);
        const m = parseInt(wibParts.find(p => p.type === 'minute').value);
        const s = parseInt(wibParts.find(p => p.type === 'second').value);
        const currentTotalSeconds = h * 3600 + m * 60 + s;

        let nextPrayerName = '';
        let nextPrayerTimeStr = '';
        let minDiff = Infinity;
        let currentPrayerIdx = -1;

        const prayerEntries = Object.entries(CONFIG.prayerTimes);
        
        prayerEntries.forEach(([name, timeStr], index) => {
            const [pHour, pMin] = timeStr.split(':').map(Number);
            const pTotalSeconds = pHour * 3600 + pMin * 60;

            // Highlight Logic: Find the most recent prayer that has passed
            if (currentTotalSeconds >= pTotalSeconds) {
                currentPrayerIdx = index;
            }

            // Next Prayer Logic
            let diff = pTotalSeconds - currentTotalSeconds;
            if (diff <= 0) diff += 24 * 3600; // Prayer is tomorrow

            if (diff < minDiff) {
                minDiff = diff;
                nextPrayerName = name;
                nextPrayerTimeStr = timeStr;
            }
        });

        // Night time handle (after Isya, before Subuh)
        if (currentPrayerIdx === -1) currentPrayerIdx = 5;

        // Update UI Elements
        this.elements.nextName.textContent = nextPrayerName.toUpperCase();
        this.elements.nextTime.textContent = nextPrayerTimeStr;
        
        const countH = Math.floor(minDiff / 3600);
        const countM = Math.floor((minDiff % 3600) / 60);
        const countS = minDiff % 60;
        this.elements.countdown.textContent = `Menuju Adzan: ${this.pad(countH)}:${this.pad(countM)}:${this.pad(countS)}`;

        // Update Grid Highlight
        this.elements.prayerItems.forEach((item, idx) => {
            if (idx === currentPrayerIdx) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    pad(num) {
        return String(num).padStart(2, '0');
    }
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
    new DigitalSignage();
});
