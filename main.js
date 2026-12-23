(function () {
    'use strict';

    const STOP_WORDS = new Set([
        'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
        'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
        'can', 'could', 'did', 'do', 'does', 'doing', 'down', 'during',
        'each', 'few', 'for', 'from', 'further',
        'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
        'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just',
        'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now',
        'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
        'same', 'she', 'should', 'so', 'some', 'such',
        'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too',
        'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would',
        'you', 'your', 'yours', 'yourself', 'yourselves'
    ]);
    const SAMPLE_TEXT = `Good typography is invisible. When every numeral aligns on a strict baseline and every border sits on a single pixel grid, the interface stops competing for attention and starts serving the reader.
        Every word carries weight. Whether you are drafting technical documentation, editing an essay, or tightening product copy, precision in language begins with clear measurement. Notice how restraint sharpens readability!`;

    const themeToggle = document.getElementById('theme-toggle');
    const textInput = document.getElementById('text-input');
    const btnSample = document.getElementById('btn-sample');
    const btnCopy = document.getElementById('btn-copy');
    const btnClear = document.getElementById('btn-clear');
    const btnSortUnique = document.getElementById('btn-sort-unique');
    const sortLabel = document.getElementById('sort-label');

    const statWords = document.getElementById('stat-words');
    const statUniqueSub = document.getElementById('stat-unique-sub');
    const statChars = document.getElementById('stat-chars');
    const statCharsNoSpace = document.getElementById('stat-chars-no-space');
    const charNoSpaceInline = document.getElementById('char-no-space-inline');
    const statLines = document.getElementById('stat-lines');
    const statVowels = document.getElementById('stat-vowels');
    const statSentences = document.getElementById('stat-sentences');
    const statSpaces = document.getElementById('stat-spaces');
    const readingTimeEl = document.getElementById('reading-time');
    const liveStatusEl = document.getElementById('live-status');
    const liveStatusText = document.getElementById('live-status-text');

    const toggleStopwords = document.getElementById('toggle-stopwords');
    const frequentWordsList = document.getElementById('frequent-words-list');
    const uniqueSearch = document.getElementById('unique-search');
    const uniqueCountBadge = document.getElementById('unique-count-badge');
    const uniqueWordsContainer = document.getElementById('unique-words-container');

    let sortMode = 'alpha'; // 'alpha' | 'appearance'
    let cachedUniqueWords = [];
    let cachedFrequencyMap = new Map();

    const toastEl = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    let toastTimer = null;

    function showToast(message) {
        toastMessage.textContent = message;
        toastEl.classList.add('is-visible');

        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove('is-visible');
        }, 2000);
    }
    function initTheme() {
        let savedTheme = null;
        try {
            savedTheme = localStorage.getItem('lexicount-theme');
        } catch (err) { console.log(err); }

        if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }
    function handleThemeToggle() {
        const isDark = document.documentElement.classList.toggle('dark');
        try {
            localStorage.setItem('lexicount-theme', isDark ? 'dark' : 'light');
        } catch (err) { console.log(err); }
    }

    function extractWords(text) {
        if (!text.trim()) return [];
        const matches = text.toLowerCase().match(/[a-z0-9]+(?:['’-][a-z0-9]+)*/g);
        return matches ? matches : [];
    }
    function escapeHtml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    function renderFrequentWords(totalWords) {
        const filterStop = toggleStopwords.checked;
        let entries = Array.from(cachedFrequencyMap.entries());
        if (filterStop) {
            entries = entries.filter(([word]) => !STOP_WORDS.has(word));
        }
        entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
        const topWords = entries.slice(0, 8);

        if(topWords.length === 0) {
            frequentWordsList.innerHTML = `
                <div class="empty">
                    ${totalWords === 0 ? 'Waiting input.' : 'No words remain with stop-word filter active.'}
                </div>`;
            return;
        }

        const maxCount = topWords[0][1];
        frequentWordsList.innerHTML = topWords.map(([word, count]) => {
            const percentOfTotal = ((count / totalWords) * 100).toFixed(1);
            const barWidth = Math.max(4, Math.round((count / maxCount) * 100));

            return `
                <div class="freq__row">
                    <div class="freq__word">${escapeHtml(word)}</div>
                    <div class="freq__count">${count}</div>
                    <div class="freq__share">${percentOfTotal}%</div>
                    <div class="freq__dist">
                        <div class="bar">
                            <div class="bar__fill" style="width: ${barWidth}%"></div>
                        </div>
                    </div>
                </div>`;
        }).join('');
    }
    function renderUniqueWords() {
        const query = uniqueSearch.value.trim().toLowerCase();
        let list = [...cachedUniqueWords];
        if (sortMode === 'alpha') {
            list.sort((a, b) => a.localeCompare(b));
        }

        uniqueCountBadge.textContent = `[${cachedUniqueWords.length.toLocaleString()}]`;

        if (query) {
            list = list.filter(word => word.includes(query));
        }

        if (list.length === 0) {
            uniqueWordsContainer.innerHTML = `
                <div class="empty empty--wide">
                    ${cachedUniqueWords.length === 0 ? 'No unique words indexed.' : `No match for "${escapeHtml(query)}"`}
                </div>`;
            return;
        }

        const displayLimit = 300;
        const visibleList = list.slice(0, displayLimit);
        const remaining = list.length - displayLimit;

        let html = visibleList.map(word => {
            const count = cachedFrequencyMap.get(word) || 1;
            return `
                <span class="tag">
                    <span>${escapeHtml(word)}</span>
                    ${count > 1 ? `<span class="tag__count">${count}</span>` : ''}
                </span>`;
        }).join('');

        if (remaining > 0) {
            html += `<span class="tag tag--more">+${remaining} more</span>`;
        }

        uniqueWordsContainer.innerHTML = html;
    }
    function analyzeText() {
        const rawText = textInput.value;
        const totalChars = rawText.length;
        const spacesMatches = rawText.match(/ /g);
        const totalSpaces = spacesMatches ? spacesMatches.length : 0;
        const charsNoSpace = rawText.replace(/\s/g, '').length;
        const totalLines = rawText.length === 0 ? 0 : rawText.split(/\r\n|\r|\n/).length;
        const vowelMatches = rawText.match(/[aeiou]/gi);
        const totalVowels = vowelMatches ? vowelMatches.length : 0;

        const sentenceMatches = rawText.match(/[^.!?]+[.!?]+/g);
        let totalSentences = 0;
        if(sentenceMatches) {
            // Keep only non-empty sentences and count them
            const validSentences = sentenceMatches.filter(s => s.trim() !== "");
            totalSentences = validSentences.length;
        } else if (rawText.trim() !== "") {
            totalSentences = 1;
        }

        const words = extractWords(rawText);
        const totalWords = words.length;

        const freqMap = new Map();
        const uniqueAppearance = [];
        for (const word of words) {
            if (!freqMap.has(word)) {
                freqMap.set(word, 1);
                uniqueAppearance.push(word);
            } else {
                freqMap.set(word, freqMap.get(word) + 1);
            }
        }

        cachedFrequencyMap = freqMap;
        cachedUniqueWords = uniqueAppearance;

        statWords.textContent = totalWords.toLocaleString();
        statUniqueSub.textContent = `${uniqueAppearance.length.toLocaleString()} unique`;
        statChars.textContent = totalChars.toLocaleString();
        statCharsNoSpace.textContent = `${charsNoSpace.toLocaleString()} no spaces`;
        charNoSpaceInline.textContent = `${charsNoSpace.toLocaleString()} chars excl. whitespace`;
        statLines.textContent = totalLines.toLocaleString();
        statVowels.textContent = totalVowels.toLocaleString();
        statSentences.textContent = totalSentences.toLocaleString();
        statSpaces.textContent = totalSpaces.toLocaleString();

        if (totalWords === 0) {
            readingTimeEl.textContent = '0s';
            liveStatusEl.classList.remove('is-live');
            liveStatusText.textContent = 'Ready';
        } else {
            const minutes = totalWords / 200;
            if (minutes < 1) {
                const secs = Math.max(1, Math.round(minutes * 60));
                readingTimeEl.textContent = `${secs}s`;
            } else {
                readingTimeEl.textContent = `${Math.ceil(minutes)}m`;
            }
            liveStatusEl.classList.add('is-live');
            liveStatusText.textContent = 'Live';
        }

        renderFrequentWords(totalWords);
        renderUniqueWords();
    }

    function handleCopyText() {
        const text = textInput.value;
        if (!text) {
            showToast('Buffer is empty');
            return;
        }
        const tempTextarea = document.createElement('textarea');
        tempTextarea.value = text;
        tempTextarea.setAttribute('readonly', '');
        tempTextarea.style.position = 'absolute';
        tempTextarea.style.left = '-9999px';
        document.body.appendChild(tempTextarea);
        tempTextarea.select();
        try {
            document.execCommand('copy');
            showToast('Copied to clipboard');
        } catch (err) {
            showToast('Copy failed');
        }
        document.body.removeChild(tempTextarea);
    }
    
    // Events
    textInput.addEventListener('input', analyzeText);
    toggleStopwords.addEventListener('change', () => {
        renderFrequentWords(extractWords(textInput.value).length);
    });
    uniqueSearch.addEventListener('input', renderUniqueWords);
    btnSortUnique.addEventListener('click', () => {
        sortMode = sortMode === 'alpha' ? 'appearance' : 'alpha';
        sortLabel.textContent = sortMode === 'alpha' ? 'Sort: A–Z' : 'Sort: First seen';
        renderUniqueWords();
    });
    btnSample.addEventListener('click', () => {
        textInput.value = SAMPLE_TEXT;
        analyzeText();
        textInput.focus();
        showToast('Sample loaded');
    });
    btnCopy.addEventListener('click', handleCopyText);
    btnClear.addEventListener('click', () => {
        if (!textInput.value) return;
        textInput.value = '';
        uniqueSearch.value = '';
        analyzeText();
        textInput.focus();
        showToast('Buffer cleared');
    });
    themeToggle.addEventListener('click', handleThemeToggle);
    initTheme();
    analyzeText();
})();