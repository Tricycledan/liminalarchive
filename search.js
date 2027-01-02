/**
 * The Liminal Archive — Search
 *
 * Entries come from titles.json. Each needs a "title" and a "url", and can have:
 *   "author", "category", "description"
 *   For a work, "category" is "Section · Type — Series"
 *   "status": "coming-soon"  listed after published pages and labelled
 *   "fullText": "….txt"      a plain text copy of the PDF, so its words are searched too
 * "url" and "fullText" are relative to the folder this script is in.
 * Entries in the category "Navigation" are listed last.
 *
 * Every word typed has to match the start of a word, in any order. Small words
 * such as "the" are ignored. If nothing matches, words of five letters or more
 * may be one letter off, so small typing mistakes still find results.
 */

(function () {
    // Resolve paths from this script's own location, so search works on any
    // page, including the 404 page shown at made-up addresses.
    const base = (document.currentScript && document.currentScript.src) || document.baseURI;
    const resolveUrl = url => new URL(url, base).href;

    const searchBar    = document.getElementById('searchBar');
    const searchButton = document.getElementById('searchButton');
    const resultsDiv   = document.getElementById('searchResults');
    if (!searchBar || !searchButton || !resultsDiv) return;

    const container = searchBar.parentElement;
    const SMALL_WORDS = new Set(['a', 'an', 'and', 'in', 'of', 'on', 'or', 'the', 'to']);
    const WEIGHTS = { title: 10, author: 8, category: 5, description: 3, text: 1 };

    searchBar.setAttribute('autocomplete', 'off');
    const status = document.createElement('p');
    status.className = 'visually-hidden';
    status.setAttribute('role', 'status');
    container.appendChild(status);

    // ---------- Words ----------
    const plain = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const words = text => plain(text).match(/[\p{L}\p{N}]+/gu) || [];

    function queryWords() {
        const all = words(searchBar.value);
        const main = all.filter(word => !SMALL_WORDS.has(word));
        return main.length ? main : all;
    }

    /** True when the words differ by at most one added, missing or changed letter. */
    function isClose(a, b) {
        if (Math.abs(a.length - b.length) > 1) return false;
        let i = 0;
        while (i < a.length && a[i] === b[i]) i++;
        return a.slice(i + 1) === b.slice(i + 1)
            || a.slice(i) === b.slice(i + 1)
            || a.slice(i + 1) === b.slice(i);
    }

    const startsWith = (word, typed) => word.startsWith(typed);
    const looksLike  = (word, typed) => startsWith(word, typed) || (typed.length > 4 && isClose(word, typed));

    // ---------- Data ----------
    let entries = null;     // null until titles.json has loaded
    let failed  = false;

    function index(entry) {
        entry.words = {};
        for (const field of Object.keys(WEIGHTS)) entry.words[field] = words(entry[field] || '');
    }

    /** Skips entries that would break the results, and says which ones. */
    function isUsable(entry) {
        const usable = typeof entry.title === 'string' && typeof entry.url === 'string';
        if (!usable) console.error('[Search] Skipped an entry without a title or url:', entry);
        return usable;
    }

    async function loadText(entry) {
        entry.textState = 'loading';
        try {
            const response = await fetch(resolveUrl(entry.fullText));
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            entry.text = (await response.text()).replace(/\s+/g, ' ').trim();
            index(entry);
            entry.textState = 'ready';
        } catch (err) {
            // Search still works on the title and description
            entry.textState = 'failed';
            console.error(`[Search] Could not load ${entry.fullText}:`, err.message);
        }
    }

    /** Loads the texts not loaded yet, including any that failed before. */
    function loadTexts() {
        (entries || [])
            .filter(entry => entry.fullText && (!entry.textState || entry.textState === 'failed'))
            .forEach(entry => loadText(entry).then(refresh));
    }

    let loading = null;
    function load() {
        loading = loading || (async () => {
            failed = false;
            try {
                const response = await fetch(resolveUrl('titles.json'));
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();
                entries = data.filter(isUsable);
                entries.forEach(index);
                loadTexts();
            } catch (err) {
                console.error('[Search] Could not load titles.json:', err.message);
                failed = true;
                loading = null;     // try again next time the box is used
            }
            refresh();
        })();
    }

    // ---------- Matching ----------
    function score(entry, typedWords, matches) {
        let total = 0;
        for (const typed of typedWords) {
            let best = 0;
            for (const [field, weight] of Object.entries(WEIGHTS)) {
                if (weight > best && entry.words[field].some(word => matches(word, typed))) best = weight;
            }
            if (!best) return 0;
            total += best;
        }
        return total;
    }

    // Published works and sections first, then unfinished sections, then plain navigation
    function group(entry) {
        if (entry.status === 'coming-soon') return 1;
        return entry.category === 'Navigation' ? 2 : 0;
    }

    function find(typedWords) {
        for (const matches of [startsWith, looksLike]) {
            const found = entries
                .map(entry => ({ entry, score: score(entry, typedWords, matches) }))
                .filter(result => result.score > 0)
                .sort((a, b) => group(a.entry) - group(b.entry) || b.score - a.score);
            if (found.length) return { found: found.map(result => result.entry), matches };
        }
        return { found: [], matches: startsWith };
    }

    // ---------- Showing results ----------
    /** Adds text to an element with the matching words in bold. */
    function addText(element, text, typedWords, matches) {
        for (const part of text.split(/([\p{L}\p{N}\p{M}]+)/u)) {
            const hit = part && typedWords.some(typed => matches(plain(part), typed));
            element.append(hit ? Object.assign(document.createElement('strong'), { textContent: part }) : part);
        }
    }

    function makeSpan(className) {
        return Object.assign(document.createElement('span'), { className });
    }

    /** The description if it has a match, otherwise the matching part of the text. */
    function snippet(entry, typedWords, matches) {
        const hasMatch = text => words(text).some(word => typedWords.some(typed => matches(word, typed)));
        const text = entry.text || '';
        if (hasMatch(entry.description || '') || !hasMatch(text)) return entry.description || '';

        const hit = [...text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)]
            .find(match => typedWords.some(typed => matches(plain(match[0]), typed)));
        if (!hit) return entry.description || '';
        const start = hit.index < 50 ? 0 : text.lastIndexOf(' ', hit.index - 40) + 1;
        const space = text.indexOf(' ', hit.index + 80);
        const end   = space === -1 ? text.length : space;
        return (start ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
    }

    let announceTimer = null;
    function announce(message, immediate = false) {
        clearTimeout(announceTimer);
        if (immediate || !message) {
            status.textContent = message;
            return;
        }
        announceTimer = setTimeout(() => { status.textContent = message; }, 350);
    }

    function close() {
        clearTimeout(announceTimer);
        status.textContent = '';
        resultsDiv.style.display = 'none';
    }

    function showMessage(message, immediate = false) {
        resultsDiv.replaceChildren(Object.assign(document.createElement('p'), { className: 'no-results', textContent: message }));
        announce(message, immediate);
    }

    function show(immediate = false) {
        const typedWords = queryWords();
        if (!typedWords.length) {
            announce('', true);
            close();
            return;
        }
        resultsDiv.style.display = 'block';

        if (!entries) {
            showMessage(failed ? 'Search is unavailable right now. Please try again.' : 'Searching…', immediate);
            return;
        }

        const { found, matches } = find(typedWords);
        if (!found.length) {
            if (entries.some(entry => entry.textState === 'loading')) {
                showMessage('Searching…', immediate);
            } else if (entries.some(entry => entry.textState === 'failed')) {
                showMessage('Nothing found, but some texts could not be searched. Please try again.', immediate);
            } else {
                showMessage('Nothing found. The archive may not yet contain this knowledge.', immediate);
            }
            return;
        }

        resultsDiv.replaceChildren(...found.map(entry => {
            const link  = Object.assign(document.createElement('a'), { href: resolveUrl(entry.url) });
            // PDFs open in a new tab
            if (entry.url.toLowerCase().endsWith('.pdf')) {
                link.target = '_blank';
                link.rel = 'noopener';
            }

            const title = makeSpan('result-title');
            const meta  = makeSpan('result-meta');
            const category = makeSpan('result-category');
            const text  = makeSpan('result-snippet');

            addText(title, entry.title, typedWords, matches);
            const tag = entry.status === 'coming-soon' ? 'Coming soon' : (link.target ? 'PDF' : '');
            category.textContent = [entry.category, tag].filter(Boolean).join(' — ');
            addText(text, snippet(entry, typedWords, matches), typedWords, matches);
            meta.append(category, text);
            link.append(title, meta);
            if (link.target) {
                const note = makeSpan('visually-hidden');
                note.textContent = ' (opens in a new tab)';
                link.append(note);
            }
            return link;
        }));
        announce(found.length === 1 ? '1 result' : `${found.length} results`, immediate);
    }

    /** Redraws open results when data arrives, unless the visitor is already moving through them. */
    function refresh() {
        const isOpen = resultsDiv.style.display === 'block';
        if (isOpen && !resultsDiv.contains(document.activeElement)) show();
    }

    // ---------- Controls ----------
    function goToResults() {
        load();
        if (!queryWords().length) {
            searchBar.focus();
            return;
        }
        show(true);
        const first = resultsDiv.querySelector('a');
        if (first) first.focus();
    }

    searchBar.addEventListener('focus', () => { load(); loadTexts(); show(); });
    searchBar.addEventListener('input', () => { load(); show(); });
    searchButton.addEventListener('click', goToResults);

    container.addEventListener('keydown', e => {
        const links = [...resultsDiv.querySelectorAll('a')];
        const at = links.indexOf(document.activeElement);

        if (e.key === 'Escape') {
            if (at !== -1) searchBar.focus();
            close();
        } else if (e.key === 'Enter' && e.target === searchBar) {
            e.preventDefault();
            goToResults();
        } else if (e.key === 'ArrowDown' && e.target !== searchButton) {
            e.preventDefault();
            if (at === -1) goToResults();
            else if (links[at + 1]) links[at + 1].focus();
        } else if (e.key === 'ArrowUp' && at !== -1) {
            e.preventDefault();
            (links[at - 1] || searchBar).focus();
        }
    });

    // Close when focus or a tap moves elsewhere. iPhones don't always send "click" for blank areas.
    container.addEventListener('focusout', e => {
        if (e.relatedTarget && !container.contains(e.relatedTarget)) close();
    });
    document.addEventListener('pointerdown', e => {
        if (!container.contains(e.target)) {
            close();
            if (document.activeElement && container.contains(document.activeElement)) {
                document.activeElement.blur();
            }
        }
    });
})();
